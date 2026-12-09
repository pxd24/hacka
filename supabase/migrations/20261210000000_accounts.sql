-- Accounts: client companies with seat limits, invite codes, roles, a
-- platform owner, and access requests from the landing page.
--
-- Roles
--   platform owner  creates companies, sets their seat limit, issues the first
--                   manager invite, reads access requests.
--   manager         (per company) invites employees within the seat limit,
--                   removes members, edits company settings, sees team analytics.
--   employee        takes challenges; sees own attempts and the XP leaderboard.
-- Demo banks (is_demo) stay open to anonymous visitors and are never writable.
--
-- Every check runs in the database (RLS + SECURITY DEFINER functions). The
-- browser only ever holds the anon key.

-- ── Companies ────────────────────────────────────────────────────────────
alter table public.banks
  add column if not exists is_demo boolean not null default false,
  add column if not exists seat_limit integer not null default 0 check (seat_limit >= 0),
  add column if not exists pass_mark integer not null default 70 check (pass_mark between 0 and 100),
  add column if not exists welcome jsonb not null default '{}'::jsonb;

update public.banks set is_demo = true where id in ('bank-aurora', 'bank-kestrel');

alter table public.employees
  add column if not exists user_id uuid unique references auth.users(id) on delete set null,
  add column if not exists email text,
  add column if not exists active boolean not null default true;

-- ── Platform owner ───────────────────────────────────────────────────────
create table if not exists public.platform_owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.platform_owners enable row level security;
create policy "see own owner row" on public.platform_owners
  for select to authenticated using (user_id = auth.uid());

create or replace function public.is_platform_owner()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.platform_owners where user_id = auth.uid()) $$;

create or replace function public.is_anonymous()
returns boolean language sql stable
as $$ select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) $$;

create or replace function public.current_role_name()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where user_id = auth.uid() $$;

create or replace function public.is_manager_of(target_bank text)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (
  select 1 from public.profiles p join public.banks b on b.id = p.bank_id
  where p.user_id = auth.uid() and p.bank_id = target_bank and p.role in ('manager','admin') and not b.is_demo
) $$;

-- ── Invites ──────────────────────────────────────────────────────────────
create table if not exists public.invites (
  code text primary key,
  bank_id text references public.banks(id) on delete cascade,   -- null for an owner invite
  role text not null check (role in ('employee','manager','owner')),
  department_id text references public.departments(id) on delete set null,
  full_name text,
  title text,
  email text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_by uuid references auth.users(id) on delete set null,
  used_at timestamptz,
  revoked boolean not null default false,
  check ((role = 'owner') = (bank_id is null))
);
create index if not exists invites_bank on public.invites (bank_id);
alter table public.invites enable row level security;
create policy "owner or company manager reads invites" on public.invites
  for select to authenticated using (public.is_platform_owner() or (bank_id is not null and public.is_manager_of(bank_id)));

-- Seats in use = active members + open invites.
create or replace function public.seats_used(target_bank text)
returns integer language sql stable security definer set search_path = public
as $$
  select (select count(*) from public.employees where bank_id = target_bank and user_id is not null and active)::int
       + (select count(*) from public.invites where bank_id = target_bank and used_by is null and not revoked and expires_at > now())::int
$$;

create or replace function public.new_code()
returns text language sql volatile
as $$ select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)) $$;  -- 48 random bits; single use, expires

create or replace function public.create_invite(
  p_bank text, p_role text, p_department text default null,
  p_full_name text default null, p_title text default null, p_email text default null)
returns text language plpgsql security definer set search_path = public
as $$
declare b public.banks; c text;
begin
  if auth.uid() is null or public.is_anonymous() then raise exception 'sign in required'; end if;
  if p_role not in ('employee','manager') then raise exception 'invalid role'; end if;
  select * into b from public.banks where id = p_bank for update;   -- serialises seat checks
  if b.id is null or b.is_demo then raise exception 'unknown company'; end if;
  if not (public.is_platform_owner() or public.is_manager_of(p_bank)) then raise exception 'not allowed'; end if;
  if p_department is not null and not exists (select 1 from public.departments where id = p_department and bank_id = p_bank) then
    raise exception 'unknown department';
  end if;
  if public.seats_used(p_bank) >= b.seat_limit then raise exception 'no seats left: ask the platform owner for more accounts'; end if;
  c := public.new_code();
  insert into public.invites (code, bank_id, role, department_id, full_name, title, email, created_by)
  values (c, p_bank, p_role, p_department, nullif(trim(p_full_name), ''), nullif(trim(p_title), ''), nullif(lower(trim(p_email)), ''), auth.uid());
  return c;
end $$;

create or replace function public.revoke_invite(p_code text)
returns void language plpgsql security definer set search_path = public
as $$
declare i public.invites;
begin
  select * into i from public.invites where code = p_code;
  if i.code is null then raise exception 'unknown invite'; end if;
  if not (public.is_platform_owner() or (i.bank_id is not null and public.is_manager_of(i.bank_id))) then raise exception 'not allowed'; end if;
  update public.invites set revoked = true where code = p_code and used_by is null;
end $$;

-- Public check before sign-up: which company and role a code is for.
create or replace function public.peek_invite(p_code text)
returns table (company text, role text, full_name text, valid boolean)
language sql stable security definer set search_path = public
as $$
  select coalesce(b.name, 'Argent'), i.role, i.full_name,
         (i.used_by is null and not i.revoked and i.expires_at > now())
  from public.invites i left join public.banks b on b.id = i.bank_id
  where i.code = upper(trim(p_code))
$$;

create or replace function public.redeem_invite(p_code text, p_full_name text default null)
returns text language plpgsql security definer set search_path = public
as $$
declare i public.invites; emp text; dep text; uemail text;
begin
  if auth.uid() is null or public.is_anonymous() then raise exception 'sign in required'; end if;
  select * into i from public.invites where code = upper(trim(p_code)) for update;
  if i.code is null or i.revoked or i.used_by is not null or i.expires_at <= now() then raise exception 'invite is not valid'; end if;
  select email into uemail from auth.users where id = auth.uid();
  if i.email is not null and lower(uemail) <> i.email then raise exception 'this invite is for a different email address'; end if;

  if i.role = 'owner' then
    insert into public.platform_owners (user_id) values (auth.uid()) on conflict do nothing;
    update public.invites set used_by = auth.uid(), used_at = now() where code = i.code;
    return 'owner';
  end if;

  if exists (select 1 from public.profiles p join public.banks b on b.id = p.bank_id where p.user_id = auth.uid() and not b.is_demo) then
    raise exception 'this account already belongs to a company';
  end if;
  dep := coalesce(i.department_id, (select id from public.departments where bank_id = i.bank_id order by id limit 1));
  emp := 'u-' || replace(auth.uid()::text, '-', '');
  insert into public.employees (id, bank_id, department_id, full_name, title, role, joined_on, user_id, email)
  values (emp, i.bank_id, dep,
          coalesce(nullif(trim(p_full_name), ''), i.full_name, split_part(uemail, '@', 1)),
          jsonb_build_object('en', coalesce(i.title, initcap(i.role)), 'lt', coalesce(i.title, case i.role when 'manager' then 'Vadovas' else 'Darbuotojas' end)),
          i.role, current_date, auth.uid(), uemail)
  on conflict (id) do update set bank_id = excluded.bank_id, department_id = excluded.department_id, role = excluded.role, active = true, user_id = auth.uid();
  insert into public.profiles (user_id, bank_id, employee_id, role) values (auth.uid(), i.bank_id, emp, i.role)
  on conflict (user_id) do update set bank_id = excluded.bank_id, employee_id = excluded.employee_id, role = excluded.role;
  update public.invites set used_by = auth.uid(), used_at = now() where code = i.code;
  return i.role;
end $$;

-- Removing a member frees the seat; their past attempts stay with the company.
create or replace function public.remove_member(p_employee text)
returns void language plpgsql security definer set search_path = public
as $$
declare e public.employees;
begin
  select * into e from public.employees where id = p_employee;
  if e.id is null then raise exception 'unknown member'; end if;
  if not (public.is_platform_owner() or public.is_manager_of(e.bank_id)) then raise exception 'not allowed'; end if;
  if e.user_id = auth.uid() then raise exception 'you cannot remove yourself'; end if;
  delete from public.profiles where user_id = e.user_id and bank_id = e.bank_id;
  update public.employees set active = false, user_id = null where id = p_employee;
end $$;

-- ── Owner board ──────────────────────────────────────────────────────────
create or replace function public.owner_list_companies()
returns table (id text, name text, short_name text, primary_color text, accent_color text,
               seat_limit integer, members integer, open_invites integer, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  return query
    select b.id, b.name, b.short_name, b.primary_color, b.accent_color, b.seat_limit,
      (select count(*) from public.employees e where e.bank_id = b.id and e.user_id is not null and e.active)::int,
      (select count(*) from public.invites i where i.bank_id = b.id and i.used_by is null and not i.revoked and i.expires_at > now())::int,
      b.created_at
    from public.banks b where not b.is_demo order by b.created_at desc;
end $$;

create or replace function public.owner_create_company(p_name text, p_short text, p_primary text, p_accent text, p_seats integer)
returns text language plpgsql security definer set search_path = public
as $$
declare bid text;
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  if length(trim(p_name)) < 2 then raise exception 'name is required'; end if;
  if p_primary !~ '^#[0-9a-fA-F]{6}$' or p_accent !~ '^#[0-9a-fA-F]{6}$' then raise exception 'colours must be #RRGGBB'; end if;
  if p_seats < 1 or p_seats > 100000 then raise exception 'seat limit must be between 1 and 100000'; end if;
  bid := 'org-' || lower(substr(md5(gen_random_uuid()::text), 1, 10));
  insert into public.banks (id, name, short_name, primary_color, accent_color, seat_limit, is_demo)
  values (bid, trim(p_name), coalesce(nullif(trim(p_short), ''), split_part(trim(p_name), ' ', 1)), p_primary, p_accent, p_seats, false);
  insert into public.departments (id, bank_id, specialisation, name) values
    (bid || '-inv',  bid, 'investment', '{"en":"Investment Banking","lt":"Investicinė bankininkystė"}'),
    (bid || '-risk', bid, 'risk',       '{"en":"Risk & Compliance","lt":"Rizika ir atitiktis"}'),
    (bid || '-ret',  bid, 'retail',     '{"en":"Retail Banking","lt":"Mažmeninė bankininkystė"}'),
    (bid || '-corp', bid, 'corporate',  '{"en":"Corporate Banking","lt":"Verslo bankininkystė"}');
  return bid;
end $$;

create or replace function public.owner_set_seats(p_bank text, p_seats integer)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  if p_seats < 0 or p_seats > 100000 then raise exception 'seat limit must be between 0 and 100000'; end if;
  update public.banks set seat_limit = p_seats where id = p_bank and not is_demo;
end $$;

-- ── Company settings (Configuration Studio) ──────────────────────────────
create or replace function public.update_company_settings(
  p_bank text, p_name text, p_primary text, p_accent text, p_enabled text[], p_pass integer, p_welcome jsonb)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not (public.is_platform_owner() or public.is_manager_of(p_bank)) then raise exception 'not allowed'; end if;
  if p_primary !~ '^#[0-9a-fA-F]{6}$' or p_accent !~ '^#[0-9a-fA-F]{6}$' then raise exception 'colours must be #RRGGBB'; end if;
  if cardinality(p_enabled) = 0 or not (p_enabled <@ array['investment','risk','retail','corporate']) then raise exception 'invalid specialisations'; end if;
  update public.banks set name = coalesce(nullif(trim(p_name), ''), name), primary_color = p_primary, accent_color = p_accent,
    enabled_specialisations = p_enabled, pass_mark = greatest(0, least(100, p_pass)),
    welcome = jsonb_build_object('en', left(coalesce(p_welcome ->> 'en', ''), 240), 'lt', left(coalesce(p_welcome ->> 'lt', ''), 240))
  where id = p_bank and not is_demo;
end $$;

-- ── Who am I ─────────────────────────────────────────────────────────────
create or replace function public.whoami()
returns json language sql stable security definer set search_path = public
as $$
  select json_build_object(
    'is_owner', public.is_platform_owner(),
    'is_anonymous', public.is_anonymous(),
    'bank_id', p.bank_id, 'employee_id', p.employee_id, 'role', p.role,
    'is_demo_bank', coalesce(b.is_demo, false))
  from (select 1) x
  left join public.profiles p on p.user_id = auth.uid()
  left join public.banks b on b.id = p.bank_id
$$;

-- ── Leaderboard without exposing colleagues' answers ─────────────────────
create or replace function public.bank_leaderboard(p_bank text)
returns table (employee_id text, xp integer)
language sql stable security definer set search_path = public
as $$
  select e.id, coalesce(sum(best.xp), 0)::int
  from public.employees e
  left join lateral (
    select max(a.xp_awarded) as xp from public.attempts a
    where a.employee_id = e.id group by a.challenge_id
  ) best on true
  where e.bank_id = p_bank and p_bank = public.current_bank_id() and e.active
  group by e.id
$$;

-- ── Demo entry: anonymous visitors only, demo banks only ─────────────────
create or replace function public.join_demo_bank(target_bank text)
returns void language plpgsql security definer set search_path = public
as $$
declare demo_emp text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.is_anonymous() then raise exception 'the demo is for visitors; sign out to use it'; end if;
  select e.id into demo_emp from public.employees e join public.banks b on b.id = e.bank_id
   where e.bank_id = target_bank and b.is_demo and e.id like 'emp-%-01' limit 1;
  if demo_emp is null then raise exception 'unknown demo bank'; end if;
  insert into public.profiles (user_id, bank_id, employee_id, role)
  values (auth.uid(), target_bank, demo_emp, 'employee')
  on conflict (user_id) do update set bank_id = excluded.bank_id, employee_id = excluded.employee_id;
end $$;

-- ── Tighter read policies ────────────────────────────────────────────────
-- Client companies are private: anonymous visitors only see demo banks.
drop policy if exists "banks are public branding" on public.banks;
create policy "demo banks, own company, or owner" on public.banks
  for select to anon, authenticated using (is_demo or id = public.current_bank_id() or public.is_platform_owner());

-- Employees see their own attempts; managers see the team's. In the shared
-- demo everyone sees the demo bank's attempts.
drop policy if exists "own bank attempts: read" on public.attempts;
create policy "own attempts, or managers, or demo" on public.attempts
  for select to authenticated using (
    bank_id = public.current_bank_id() and (
      employee_id = (select employee_id from public.profiles where user_id = auth.uid())
      or public.is_manager_of(bank_id)
      or exists (select 1 from public.banks b where b.id = attempts.bank_id and b.is_demo)
    ));

-- Only active members can record attempts.
drop policy if exists "own bank attempts: insert as self" on public.attempts;
create policy "own bank attempts: insert as self" on public.attempts
  for insert to authenticated with check (
    bank_id = public.current_bank_id()
    and employee_id = (select employee_id from public.profiles where user_id = auth.uid())
  );

-- Owners can see company structure (departments, members) for the board.
create policy "owner reads departments" on public.departments for select to authenticated using (public.is_platform_owner());
create policy "owner reads employees" on public.employees for select to authenticated using (public.is_platform_owner());

-- ── Access requests from the landing page ────────────────────────────────
create table if not exists public.access_requests (
  id uuid primary key default gen_random_uuid(),
  company text not null check (length(company) between 2 and 120),
  contact_name text not null check (length(contact_name) between 2 and 120),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  team_size integer check (team_size between 1 and 100000),
  message text check (length(message) <= 2000),
  created_at timestamptz not null default now()
);
alter table public.access_requests enable row level security;
create policy "anyone can request access" on public.access_requests for insert to anon, authenticated with check (true);
create policy "owner reads requests" on public.access_requests for select to authenticated using (public.is_platform_owner());

-- ── Grants ───────────────────────────────────────────────────────────────
revoke execute on function public.seats_used(text), public.new_code() from public, anon;
grant execute on function public.create_invite(text, text, text, text, text, text), public.revoke_invite(text),
  public.redeem_invite(text, text), public.remove_member(text), public.owner_list_companies(),
  public.owner_create_company(text, text, text, text, integer), public.owner_set_seats(text, integer),
  public.update_company_settings(text, text, text, text, text[], integer, jsonb), public.whoami(),
  public.bank_leaderboard(text), public.seats_used(text) to authenticated;
grant execute on function public.peek_invite(text) to anon, authenticated;
