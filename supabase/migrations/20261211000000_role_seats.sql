-- Separate seat limits for managers and employees.
--   banks.seat_limit          employee accounts
--   banks.manager_seat_limit  manager accounts
-- Seats in use per role = active members with that role + open invites for it.

alter table public.banks
  add column if not exists manager_seat_limit integer not null default 1 check (manager_seat_limit >= 0);

create or replace function public.seats_used_role(target_bank text, target_role text)
returns integer language sql stable security definer set search_path = public
as $$
  select (select count(*) from public.employees
           where bank_id = target_bank and user_id is not null and active
             and (case when role in ('manager','admin') then 'manager' else 'employee' end) = target_role)::int
       + (select count(*) from public.invites
           where bank_id = target_bank and role = target_role and used_by is null and not revoked and expires_at > now())::int
$$;

create or replace function public.create_invite(
  p_bank text, p_role text, p_department text default null,
  p_full_name text default null, p_title text default null, p_email text default null)
returns text language plpgsql security definer set search_path = public
as $$
declare b public.banks; c text; lim integer;
begin
  if auth.uid() is null or public.is_anonymous() then raise exception 'sign in required'; end if;
  if p_role not in ('employee','manager') then raise exception 'invalid role'; end if;
  select * into b from public.banks where id = p_bank for update;   -- serialises seat checks
  if b.id is null or b.is_demo then raise exception 'unknown company'; end if;
  if not (public.is_platform_owner() or public.is_manager_of(p_bank)) then raise exception 'not allowed'; end if;
  if p_department is not null and not exists (select 1 from public.departments where id = p_department and bank_id = p_bank) then
    raise exception 'unknown department';
  end if;
  lim := case p_role when 'manager' then b.manager_seat_limit else b.seat_limit end;
  if public.seats_used_role(p_bank, p_role) >= lim then
    raise exception 'no % seats left: ask the platform owner for more % accounts', p_role, p_role;
  end if;
  c := public.new_code();
  insert into public.invites (code, bank_id, role, department_id, full_name, title, email, created_by)
  values (c, p_bank, p_role, p_department, nullif(trim(p_full_name), ''), nullif(trim(p_title), ''), nullif(lower(trim(p_email)), ''), auth.uid());
  return c;
end $$;

drop function if exists public.owner_list_companies();
create function public.owner_list_companies()
returns table (id text, name text, short_name text, primary_color text, accent_color text,
               seat_limit integer, manager_seat_limit integer,
               employees integer, managers integer, open_employee_invites integer, open_manager_invites integer,
               created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  return query
    select b.id, b.name, b.short_name, b.primary_color, b.accent_color, b.seat_limit, b.manager_seat_limit,
      (select count(*) from public.employees e where e.bank_id = b.id and e.user_id is not null and e.active and e.role not in ('manager','admin'))::int,
      (select count(*) from public.employees e where e.bank_id = b.id and e.user_id is not null and e.active and e.role in ('manager','admin'))::int,
      (select count(*) from public.invites i where i.bank_id = b.id and i.role = 'employee' and i.used_by is null and not i.revoked and i.expires_at > now())::int,
      (select count(*) from public.invites i where i.bank_id = b.id and i.role = 'manager' and i.used_by is null and not i.revoked and i.expires_at > now())::int,
      b.created_at
    from public.banks b where not b.is_demo order by b.created_at desc;
end $$;

drop function if exists public.owner_create_company(text, text, text, text, integer);
create function public.owner_create_company(p_name text, p_short text, p_primary text, p_accent text, p_seats integer, p_manager_seats integer)
returns text language plpgsql security definer set search_path = public
as $$
declare bid text;
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  if length(trim(p_name)) < 2 then raise exception 'name is required'; end if;
  if p_primary !~ '^#[0-9a-fA-F]{6}$' or p_accent !~ '^#[0-9a-fA-F]{6}$' then raise exception 'colours must be #RRGGBB'; end if;
  if p_manager_seats < 1 or p_manager_seats > 10000 then raise exception 'manager accounts must be between 1 and 10000'; end if;
  if p_seats < 0 or p_seats > 100000 then raise exception 'employee accounts must be between 0 and 100000'; end if;
  bid := 'org-' || lower(substr(md5(gen_random_uuid()::text), 1, 10));
  insert into public.banks (id, name, short_name, primary_color, accent_color, seat_limit, manager_seat_limit, is_demo)
  values (bid, trim(p_name), coalesce(nullif(trim(p_short), ''), split_part(trim(p_name), ' ', 1)), p_primary, p_accent, p_seats, p_manager_seats, false);
  insert into public.departments (id, bank_id, specialisation, name) values
    (bid || '-inv',  bid, 'investment', '{"en":"Investment Banking","lt":"Investicinė bankininkystė"}'),
    (bid || '-risk', bid, 'risk',       '{"en":"Risk & Compliance","lt":"Rizika ir atitiktis"}'),
    (bid || '-ret',  bid, 'retail',     '{"en":"Retail Banking","lt":"Mažmeninė bankininkystė"}'),
    (bid || '-corp', bid, 'corporate',  '{"en":"Corporate Banking","lt":"Verslo bankininkystė"}');
  return bid;
end $$;

drop function if exists public.owner_set_seats(text, integer);
create function public.owner_set_seats(p_bank text, p_seats integer, p_manager_seats integer)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  if p_seats < 0 or p_seats > 100000 then raise exception 'employee accounts must be between 0 and 100000'; end if;
  if p_manager_seats < 0 or p_manager_seats > 10000 then raise exception 'manager accounts must be between 0 and 10000'; end if;
  update public.banks set seat_limit = p_seats, manager_seat_limit = p_manager_seats where id = p_bank and not is_demo;
end $$;

revoke execute on function public.seats_used_role(text, text) from public, anon;
revoke execute on function public.owner_list_companies(), public.owner_create_company(text, text, text, text, integer, integer),
  public.owner_set_seats(text, integer, integer) from public, anon;
grant execute on function public.seats_used_role(text, text), public.owner_list_companies(),
  public.owner_create_company(text, text, text, text, integer, integer), public.owner_set_seats(text, integer, integer) to authenticated;
