-- FICTIONAL ONLY. Explicitly run on a development project, never real intake.
begin;
insert into public.companies(id, name, aliases) values
('10000000-0000-4000-8000-000000000001', 'Sample Company 01', array['Demo Company One']),
('10000000-0000-4000-8000-000000000002', 'Sample Company 02', '{}')
on conflict (id) do nothing;

insert into public.drives(id, company_id, season, type, role, location, ctc_lpa, base_lpa, stipend_pm, cgpa_cutoff, max_backlogs, deadline, source) values
('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-27', 'fte', 'Demo Graduate Engineer', 'Demo City', 12, 9, null, 7, 0, '2027-01-15T12:00:00+05:30', 'Email'),
('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', '2026-27', 'internship', 'Demo Intern', null, null, null, 25000, null, null, null, 'Superset'),
('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', '2026-27', 'ppo', null, null, null, null, null, null, null, null, 'Offers sheet')
on conflict (id) do nothing;

insert into public.drive_branches(drive_id, branch, offers) values
('20000000-0000-4000-8000-000000000001', 'CS', 5),
('20000000-0000-4000-8000-000000000001', 'IT', 3),
('20000000-0000-4000-8000-000000000002', 'Mechanical', null),
('20000000-0000-4000-8000-000000000003', 'EXTC', null)
on conflict (drive_id, branch) do nothing;

insert into public.pending_notices(id, scrubbed_text, content_hash) values
('30000000-0000-4000-8000-000000000001', 'Fictional notice for development only.', encode(sha256(convert_to('Fictional notice for development only.', 'UTF8')), 'hex'))
on conflict (id) do nothing;
commit;
