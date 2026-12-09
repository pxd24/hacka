-- Initial schema: multi-tenant (one row per bank) with Row Level Security.
-- Every tenant-scoped table has bank_id, and policies limit each session to
-- the bank in its profile. Banks themselves (name, colours) are public
-- branding so the logged-out demo can list them.

create extension if not exists pgcrypto;

create table public.banks (
  id text primary key,
  name text not null,
  short_name text not null,
  primary_color text not null,
  accent_color text not null,
  terminology jsonb not null default '{}'::jsonb,
  enabled_specialisations text[] not null default array['investment','risk','retail','corporate'],
  created_at timestamptz not null default now()
);

create table public.departments (
  id text primary key,
  bank_id text not null references public.banks(id) on delete cascade,
  name jsonb not null,                      -- {"en": "...", "lt": "..."}
  specialisation text not null check (specialisation in ('investment','risk','retail','corporate'))
);
create index on public.departments (bank_id);

create table public.employees (
  id text primary key,
  bank_id text not null references public.banks(id) on delete cascade,
  department_id text not null references public.departments(id),
  full_name text not null,
  title jsonb not null,
  role text not null check (role in ('employee','manager','admin')),
  joined_on date not null
);
create index on public.employees (bank_id);

-- Links a Supabase auth user (including anonymous demo users) to one bank.
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  bank_id text not null references public.banks(id) on delete cascade,
  employee_id text references public.employees(id),
  role text not null default 'employee' check (role in ('employee','manager','admin'))
);

create table public.attempts (
  id text primary key,
  bank_id text not null references public.banks(id) on delete cascade,
  employee_id text not null references public.employees(id),
  challenge_id text not null,
  started_at timestamptz not null,
  submitted_at timestamptz not null,
  answers jsonb not null,
  explanation text,
  criterion_scores jsonb not null default '{}'::jsonb,
  score numeric(5,2) not null check (score between 0 and 100),
  xp_awarded integer not null check (xp_awarded >= 0)
);
create index on public.attempts (bank_id, employee_id);

-- The caller's bank. SECURITY DEFINER so policies can read profiles
-- without recursive RLS checks.
create or replace function public.current_bank_id()
returns text
language sql stable security definer set search_path = public
as $$ select bank_id from public.profiles where user_id = auth.uid() $$;

-- Lets a signed-in (possibly anonymous) demo user switch to a bank's demo
-- employee. Only seeded demo employees can be claimed this way.
create or replace function public.join_demo_bank(target_bank text)
returns void
language plpgsql security definer set search_path = public
as $$
declare demo_emp text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into demo_emp from public.employees
   where bank_id = target_bank and id like 'emp-%-01' limit 1;
  if demo_emp is null then raise exception 'unknown demo bank'; end if;
  insert into public.profiles (user_id, bank_id, employee_id, role)
  values (auth.uid(), target_bank, demo_emp, 'employee')
  on conflict (user_id) do update set bank_id = excluded.bank_id, employee_id = excluded.employee_id;
end $$;

alter table public.banks       enable row level security;
alter table public.departments enable row level security;
alter table public.employees   enable row level security;
alter table public.profiles    enable row level security;
alter table public.attempts    enable row level security;

create policy "banks are public branding" on public.banks
  for select to anon, authenticated using (true);

create policy "own bank departments" on public.departments
  for select to authenticated using (bank_id = public.current_bank_id());

create policy "own bank employees" on public.employees
  for select to authenticated using (bank_id = public.current_bank_id());

create policy "own profile" on public.profiles
  for select to authenticated using (user_id = auth.uid());

create policy "own bank attempts: read" on public.attempts
  for select to authenticated using (bank_id = public.current_bank_id());

create policy "own bank attempts: insert as self" on public.attempts
  for insert to authenticated with check (
    bank_id = public.current_bank_id()
    and employee_id = (select employee_id from public.profiles where user_id = auth.uid())
  );

grant execute on function public.join_demo_bank(text) to authenticated;
