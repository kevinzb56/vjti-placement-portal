begin;

create function public.submit_placement_correction(
  p_company text,
  p_field text,
  p_reason text,
  p_value numeric default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  company_name text;
  company_id uuid;
  payload jsonb;
  report_text text;
  report_hash text;
  suggested_value numeric;
begin
  if p_company is null or char_length(btrim(p_company)) not between 1 and 160
     or p_company ~ '[[:cntrl:]]' then
    raise exception 'Enter a company name shown on the portal.' using errcode = '22023';
  end if;
  if p_field is null or p_field not in ('ctc_lpa', 'stipend_pm')
     or p_reason is null or p_reason not in ('wrong', 'missing') then
    raise exception 'Choose the pay field and report type.' using errcode = '22023';
  end if;
  if p_reason = 'missing' and p_value is null then
    raise exception 'Enter the missing amount.' using errcode = '22023';
  end if;
  if p_value is not null then
    if p_value in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric)
       or p_value < 0 then
      raise exception 'Enter a valid amount.' using errcode = '22023';
    end if;
    if p_field = 'ctc_lpa' then
      if p_value > 99999999.9999 or p_value <> round(p_value, 4) then
        raise exception 'Enter CTC in lakh per year with up to four decimal places.' using errcode = '22023';
      end if;
      suggested_value := p_value::numeric(12,4);
    else
      if p_value > 999999999999.99 or p_value <> round(p_value, 2) then
        raise exception 'Enter stipend in rupees per month with up to two decimal places.' using errcode = '22023';
      end if;
      suggested_value := p_value::numeric(14,2);
    end if;
  end if;

  -- Resolve the company internally. Never persist caller-entered text or
  -- reveal whether a name was present in the private database.
  select c.id, c.name into company_id, company_name
  from public.companies c
  where lower(c.name) = lower(btrim(p_company));
  if not found then
    return;
  end if;

  payload := jsonb_build_object(
    'kind', 'placement_correction', 'company_id', company_id, 'company', company_name,
    'field', p_field, 'reason', p_reason, 'suggested_value', suggested_value
  );
  -- Serialize submissions per company and bound queue growth without retaining
  -- network identifiers. Keep the external response identical when capped.
  perform pg_advisory_xact_lock(hashtextextended('placement-correction:' || company_id::text, 0));
  if exists (
    select 1 from public.pending_notices
    where parsed ->> 'kind' = 'placement_correction'
      and parsed ->> 'company_id' = company_id::text
      and parsed = payload and status = 'pending'
  ) then
    return;
  end if;
  if (
    select count(*) from public.pending_notices
    where parsed ->> 'kind' = 'placement_correction'
      and parsed ->> 'company_id' = company_id::text
      and created_at >= now() - interval '1 hour'
  ) >= 12 then
    return;
  end if;

  report_text := payload::text || ' [' || gen_random_uuid()::text || ']';
  report_hash := encode(sha256(convert_to(report_text, 'UTF8')), 'hex');
  insert into public.pending_notices (scrubbed_text, parsed, content_hash)
  values (report_text, payload, report_hash);
end;
$$;

revoke all on function public.submit_placement_correction(text, text, text, numeric)
  from public, anon, authenticated;
grant execute on function public.submit_placement_correction(text, text, text, numeric)
  to anon, authenticated;

create index pending_notices_corrections_company_recent
  on public.pending_notices ((parsed ->> 'company_id'), created_at)
  where parsed ->> 'kind' = 'placement_correction';

commit;
