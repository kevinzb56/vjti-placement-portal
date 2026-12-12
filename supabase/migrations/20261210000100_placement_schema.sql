begin;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name = btrim(name) and name <> ''),
  aliases text[] not null default '{}'
);
create unique index companies_name_normalized on public.companies (lower(name));

create table public.drives (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete restrict,
  season text not null check (btrim(season) <> ''),
  type text not null check (type in ('fte', 'internship', 'ppo')),
  role text,
  location text,
  ctc_lpa numeric(12,4) check (ctc_lpa >= 0 and ctc_lpa <> 'NaN'::numeric),
  base_lpa numeric(12,4) check (base_lpa >= 0 and base_lpa <> 'NaN'::numeric),
  stipend_pm numeric(14,2) check (stipend_pm >= 0 and stipend_pm <> 'NaN'::numeric),
  cgpa_cutoff numeric(4,2) check (cgpa_cutoff between 0 and 10),
  max_backlogs integer check (max_backlogs >= 0),
  deadline timestamptz,
  source text check (source in ('Superset', 'Offers sheet', 'Email'))
);
create index drives_company_id on public.drives(company_id);
create index drives_season_type on public.drives(season, type);
create index drives_deadline on public.drives(deadline) where deadline is not null;

create table public.drive_branches (
  drive_id uuid not null references public.drives(id) on delete cascade,
  branch text not null check (branch in ('CS', 'IT', 'EXTC', 'Electronics', 'Electrical', 'Mechanical', 'Production', 'Civil', 'Textile')),
  offers integer check (offers >= 0),
  primary key (drive_id, branch)
);

create table public.pending_notices (
  id uuid primary key default gen_random_uuid(),
  scrubbed_text text not null check (btrim(scrubbed_text) <> ''),
  parsed jsonb not null default '{}'::jsonb check (jsonb_typeof(parsed) = 'object'),
  content_hash text not null unique check (content_hash ~ '^[0-9a-f]{64}$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create index pending_notices_review_queue on public.pending_notices(status, created_at);

comment on column public.drives.season is 'Academic season label, e.g. 2026-27. Importers must use the same label.';
comment on column public.drives.source is 'Provenance; PPO is a drive type, not a source.';
comment on column public.drive_branches.offers is 'Offer count, not unique students. NULL means unknown. Private raw counts must be suppressed by the public endpoint, including complementary disclosure.';
comment on column public.pending_notices.scrubbed_text is 'Must be scrubbed locally before upload. This table does not sanitize text or JSON.';
comment on column public.pending_notices.content_hash is 'Lowercase SHA-256 hex of UTF-8 scrubbed_text, computed by the caller to deduplicate intake.';

-- app_metadata is assigned by a trusted Auth administrator, never by the user.
-- No SECURITY DEFINER helper or public table access is needed.
do $$
declare t text;
begin
  foreach t in array array['companies', 'drives', 'drive_branches', 'pending_notices'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated, service_role', t);
    execute format(
      'create policy maintainers_only on public.%I for all to authenticated using ((select auth.uid()) is not null and (select auth.jwt()) -> ''app_metadata'' -> ''placement_maintainer'' = ''true''::jsonb) with check ((select auth.uid()) is not null and (select auth.jwt()) -> ''app_metadata'' -> ''placement_maintainer'' = ''true''::jsonb)', t);
  end loop;
end $$;

commit;
