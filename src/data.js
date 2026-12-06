// Fictional records for UI development. These are not VJTI placement results.
export const branches = ['CS', 'IT', 'EXTC', 'Electrical', 'Mechanical', 'Civil', 'Production', 'Textile', 'MCA', 'M.Tech'];
export const demoDate = new Date('2026-12-06T12:00:00+05:30');

const drive = (id, company, role, type, ctc, stipend, eligibleBranches, cgpa, status, deadline, offers, season = '2027', maxBacklogs = 0) => ({
  id, company, role, type, ctc, stipend, branches: eligibleBranches, cgpa, status, deadline,
  offers, season, maxBacklogs, duration: type === 'Internship' ? '6 months' : null,
  source: 'Fictional sample notice',
});

export const drives = [
  drive('d1', 'Northstar Labs', 'Software Engineer', 'Placement', 24, null, ['CS', 'IT', 'MCA', 'M.Tech'], 7.5, 'Applications open', '2026-12-08T18:00:00+05:30', 0),
  drive('d2', 'Meridian Systems', 'Graduate Engineer', 'Placement', 12, null, ['Electrical', 'EXTC', 'Mechanical'], 7, 'Applications open', '2026-12-10T12:00:00+05:30', 0),
  drive('d3', 'Orbit Finance', 'Technology Analyst', 'Placement', 18, null, ['CS', 'IT', 'EXTC'], 7, 'Interviews', '2026-12-11T10:00:00+05:30', 0),
  drive('d4', 'Atlas Mobility', 'Design Engineer', 'Placement', 10, null, ['Mechanical', 'Production'], 6.5, 'Results out', null, 14),
  drive('d5', 'Cedar Technologies', 'Software Developer', 'Placement', 16, null, ['CS', 'IT', 'EXTC', 'MCA'], 7, 'Results out', null, 23),
  drive('d6', 'Fieldwork Engineering', 'Graduate Trainee', 'Placement', 8, null, ['Civil', 'Textile', 'Production'], 6, 'Applications open', '2026-12-13T17:00:00+05:30', 0, '2027', 1),
  drive('d7', 'Northstar Labs', 'Software Engineering Intern', 'Internship', null, 65000, ['CS', 'IT', 'M.Tech'], 7.5, 'Applications open', '2026-12-09T18:00:00+05:30', 0),
  drive('d8', 'Aperture Devices', 'Embedded Systems Intern', 'Internship', null, 35000, ['EXTC', 'Electrical'], 7, 'Applications open', '2026-12-12T16:00:00+05:30', 0),
  drive('d9', 'Atlas Mobility', 'Manufacturing Intern', 'Internship', null, 25000, ['Mechanical', 'Production'], 6.5, 'Results out', null, 8),
  drive('d10', 'Loom Materials', 'Research Intern', 'Internship', null, 20000, ['Textile', 'M.Tech'], 6.5, 'Applications open', '2026-12-15T17:00:00+05:30', 0, '2027', 1),
  drive('d11', 'Orbit Finance', 'Technology Analyst', 'PPO', 20, null, ['CS', 'IT'], 7, 'Results out', null, 6),
  drive('d12', 'Aperture Devices', 'Embedded Engineer', 'PPO', 14, null, ['EXTC', 'Electrical'], 7, 'Results out', null, 4),
  drive('h1', 'Northstar Labs', 'Software Engineer', 'Placement', 22, null, ['CS', 'IT'], 7.5, 'Results out', null, 18, '2026'),
  drive('h2', 'Meridian Systems', 'Graduate Engineer', 'Placement', 11, null, ['Electrical', 'EXTC', 'Mechanical'], 7, 'Results out', null, 12, '2026'),
  drive('h3', 'Cedar Technologies', 'Software Developer', 'Placement', 15, null, ['CS', 'IT', 'MCA'], 7, 'Results out', null, 20, '2026'),
  drive('h4', 'Atlas Mobility', 'Manufacturing Intern', 'Internship', null, 22000, ['Mechanical', 'Production'], 6.5, 'Results out', null, 6, '2026'),
];

export const sampleDraft = {
  company: 'Northstar Labs', role: 'Software Engineer', season: '2027',
  drive_type: 'Placement', ctc_lpa: 24, eligible_branches: ['CS', 'IT', 'MCA', 'M.Tech'],
  cgpa_cutoff: 7.5, max_active_backlogs: 0, deadline: '2026-12-08T18:00:00+05:30',
  status: 'pending_review',
};
