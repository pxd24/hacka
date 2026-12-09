-- Tenant isolation check. Run against a database with the migration and
-- seed applied (e.g. in the Supabase SQL editor).
--
-- The whole check runs in one DO block that always ends by raising an
-- exception, so every change it makes (test user, profile) is rolled back.
--   Passed: the error message starts with "PASS".
--   Failed: the error message starts with "RLS FAIL".

do $$
declare
  uid uuid := '00000000-0000-0000-0000-0000000000a1';
  n int;
begin
  -- A test user belonging to Aurora Valley Bank.
  insert into auth.users (id, email) values (uid, 'rls-test@example.invalid');
  insert into public.profiles (user_id, bank_id, employee_id) values (uid, 'bank-aurora', 'emp-aur-01');

  -- Act as that user, the way PostgREST does for a signed-in request.
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  if exists (select 1 from public.employees where bank_id <> 'bank-aurora') then
    raise exception 'RLS FAIL: another bank''s employees are visible';
  end if;
  if exists (select 1 from public.departments where bank_id <> 'bank-aurora') then
    raise exception 'RLS FAIL: another bank''s departments are visible';
  end if;
  select count(*) into n from public.employees;
  if n = 0 then
    raise exception 'RLS FAIL: own bank employees not visible';
  end if;

  begin
    insert into public.attempts (id, bank_id, employee_id, challenge_id, started_at, submitted_at, answers, score, xp_awarded)
    values ('rls-x', 'bank-kestrel', 'emp-kes-01', 'c', now(), now(), '{}', 50, 0);
    raise exception 'RLS FAIL: wrote an attempt into another bank';
  exception when insufficient_privilege then
    null; -- expected: blocked by policy
  end;

  raise exception 'PASS: RLS isolation checks passed (Aurora session sees % own employees, 0 from other banks, cannot write to other banks)', n;
end $$;
