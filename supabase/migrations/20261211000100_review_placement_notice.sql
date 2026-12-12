begin;

-- The row lock serializes review of the same notice. An error applying any
-- field or branch rolls back the entire review, leaving the notice pending.
create function public.review_placement_notice(p_notice_id uuid, p_approve boolean)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  notice public.pending_notices%rowtype;
  fields jsonb;
  company uuid;
  drive uuid;
begin
  if p_approve is null then
    raise exception 'Choose approve or reject.';
  end if;

  select * into notice
  from public.pending_notices
  where id = p_notice_id and status = 'pending'
  for update;

  if not found then
    raise exception 'This notice is unavailable or has already been reviewed.';
  end if;

  if not p_approve then
    update public.pending_notices set status = 'rejected' where id = p_notice_id;
    return null;
  end if;

  fields := notice.parsed;
  if fields ->> 'kind' is distinct from 'placement_drive'
     or nullif(btrim(fields ->> 'company'), '') is null
     or jsonb_typeof(fields -> 'branches') is distinct from 'array' then
    raise exception 'This notice needs structured drive details before approval.';
  end if;

  insert into public.companies (name)
  values (btrim(fields ->> 'company'))
  on conflict (lower(name)) do nothing;

  select id into strict company from public.companies
  where lower(name) = lower(btrim(fields ->> 'company'));

  insert into public.drives (
    company_id, season, type, role, location, ctc_lpa, base_lpa, stipend_pm,
    cgpa_cutoff, max_backlogs, deadline, source
  ) values (
    company, fields ->> 'season', fields ->> 'type', fields ->> 'role',
    fields ->> 'location', (fields ->> 'ctc_lpa')::numeric,
    (fields ->> 'base_lpa')::numeric, (fields ->> 'stipend_pm')::numeric,
    (fields ->> 'cgpa_cutoff')::numeric, (fields ->> 'max_backlogs')::integer,
    (fields ->> 'deadline')::timestamptz, fields ->> 'source'
  ) returning id into drive;

  insert into public.drive_branches (drive_id, branch)
  select drive, branch from jsonb_array_elements_text(fields -> 'branches') as branches(branch);

  update public.pending_notices set status = 'approved' where id = p_notice_id;
  return drive;
end;
$$;

revoke all on function public.review_placement_notice(uuid, boolean) from public, anon;
grant execute on function public.review_placement_notice(uuid, boolean) to authenticated;

commit;
