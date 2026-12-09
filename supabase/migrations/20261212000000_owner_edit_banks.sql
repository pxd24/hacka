-- Owner board: list every bank (client and demo) and edit any of them.
-- Demo banks have no seat limits; their seat columns are ignored.

drop function if exists public.owner_list_companies();
create function public.owner_list_companies()
returns table (id text, name text, short_name text, primary_color text, accent_color text, is_demo boolean,
               seat_limit integer, manager_seat_limit integer,
               employees integer, managers integer, open_employee_invites integer, open_manager_invites integer,
               created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  return query
    select b.id, b.name, b.short_name, b.primary_color, b.accent_color, b.is_demo, b.seat_limit, b.manager_seat_limit,
      (select count(*) from public.employees e where e.bank_id = b.id and e.user_id is not null and e.active and e.role not in ('manager','admin'))::int,
      (select count(*) from public.employees e where e.bank_id = b.id and e.user_id is not null and e.active and e.role in ('manager','admin'))::int,
      (select count(*) from public.invites i where i.bank_id = b.id and i.role = 'employee' and i.used_by is null and not i.revoked and i.expires_at > now())::int,
      (select count(*) from public.invites i where i.bank_id = b.id and i.role = 'manager' and i.used_by is null and not i.revoked and i.expires_at > now())::int,
      b.created_at
    from public.banks b order by b.is_demo, b.created_at desc;
end $$;

create or replace function public.owner_update_bank(
  p_bank text, p_name text, p_short text, p_primary text, p_accent text, p_seats integer, p_manager_seats integer)
returns void language plpgsql security definer set search_path = public
as $$
declare b public.banks;
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  select * into b from public.banks where id = p_bank for update;
  if b.id is null then raise exception 'unknown bank'; end if;
  if length(trim(coalesce(p_name, ''))) < 2 or length(trim(p_name)) > 80 then raise exception 'name must be 2 to 80 characters'; end if;
  if length(coalesce(p_short, '')) > 24 then raise exception 'short name must be at most 24 characters'; end if;
  if p_primary !~ '^#[0-9a-fA-F]{6}$' or p_accent !~ '^#[0-9a-fA-F]{6}$' then raise exception 'colours must be #RRGGBB'; end if;
  if not b.is_demo then
    if p_seats < 0 or p_seats > 100000 then raise exception 'employee accounts must be between 0 and 100000'; end if;
    if p_manager_seats < 0 or p_manager_seats > 10000 then raise exception 'manager accounts must be between 0 and 10000'; end if;
  end if;
  update public.banks set
    name = trim(p_name),
    short_name = coalesce(nullif(trim(p_short), ''), split_part(trim(p_name), ' ', 1)),
    primary_color = p_primary, accent_color = p_accent,
    seat_limit = case when b.is_demo then seat_limit else p_seats end,
    manager_seat_limit = case when b.is_demo then manager_seat_limit else p_manager_seats end
  where id = p_bank;
end $$;

revoke execute on function public.owner_list_companies(), public.owner_update_bank(text, text, text, text, text, integer, integer) from public, anon;
grant execute on function public.owner_list_companies(), public.owner_update_bank(text, text, text, text, text, integer, integer) to authenticated;
