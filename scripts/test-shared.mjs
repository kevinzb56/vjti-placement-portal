// Run: node --experimental-strip-types scripts/test-shared.mjs
// Every name, number and address here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scrub } from '../src/shared/scrub.ts';
import { mergeDrives } from '../src/shared/merge.ts';

const gone = (text, ...secrets) => {
  const { clean, removed } = scrub(text);
  for (const s of secrets) assert.ok(!clean.includes(s), `left "${s}" in: ${clean}`);
  assert.ok(removed > 0);
  return clean;
};
const kept = (text) => assert.deepEqual(scrub(text), { clean: text, removed: 0 });

test('emails and phones', () => {
  gone('Write to hr.team@example.com or ravi [at] example [dot] in', 'example.com', 'ravi');
  assert.equal(scrub('Ring 9000000001, then wait.').clean, 'Ring [phone], then wait.');
  gone('Call 9000000001, +91 90000 00002 or 090000-00003', '9000000001', '90000 00002', '090000-00003');
});

test('registration and roll numbers', () => {
  gone('Registration No: 231000001', '231000001');
  gone('Your roll 21CS1045 is noted', '21CS1045');
  gone('ID 231000002', '231000002');
});

test('a student row goes entirely, with its marks', () => {
  const clean = gone('Shortlist\n1 | 231000003 | Testy Person | CS | 8.91\n2 | 231000004 | Sample Student | IT | 7.40', 'Testy', 'Sample', '8.91', '7.40');
  assert.ok(clean.includes('Shortlist'));
});

test('names by label, title, greeting, sign-off and list', () => {
  gone('Contact Person: Asha Demo', 'Asha');
  gone('For queries, call Asha Demo (9000000001) today', 'Asha', 'Demo');
  kept('Please contact Training Office or mail Placement Cell.');
  gone('Please meet Mr. Vikram Placeholder today', 'Vikram', 'Placeholder');
  gone('Dear Neha,\nYou are invited', 'Neha');
  gone('See you.\n\nThanks and regards,\nMeera Specimen\nHR, Example Ltd', 'Meera', 'Specimen');
  gone('The following students are shortlisted:\n1. Arjun Testcase\n2. KIRAN DUMMY - IT\n\nReport at 10 am.', 'Arjun', 'KIRAN');
  gone('Selected students: Arjun Testcase, Kiran Dummy', 'Arjun', 'Kiran');
});

test('a contact line loses the person and keeps the rest', () => {
  const clean = gone('Contact Person: Asha Demo, 9000000001, asha@example.com. CTC 12 LPA', 'Asha', '9000000001', 'asha@');
  assert.ok(clean.includes('CTC 12 LPA'));
  gone('1. Kiran Dummy - 9000000002', 'Kiran', '9000000002');
  gone('Arjun Testcase (arjun@example.com)', 'Arjun');
  assert.ok(scrub('Helpline: 9000000003').clean.includes('Helpline'));
});

test('what a notice needs is left alone', () => {
  kept('Company: Example Technologies Pvt Ltd\nRole: Software Engineer\nLocation: Mumbai, Pune');
  kept('CTC: ₹12,00,000 per annum (12 LPA). Base ₹1000000. Stipend Rs. 50,000 a month.');
  kept('Eligibility: CGPA 7.5 and above, no active backlogs, 60% in 10th and 12th.');
  kept('Apply by 2026-12-20 17:00. Season 2026-27. Batch of 2027.');
  kept('Stipend 60000-80000 a month. CTC 700000 - 900000. Range 65000 - 75000.');
  kept('Stipend range: 60000-80000');
  kept('Dear Students,\nDr. Reddy\'s Laboratories is visiting.\nContact us on the portal.');
  kept('Shortlisted candidates will attend:\nOnline Assessment\nTechnical Interview');
});

const drive = { company: 'Example Pvt. Ltd.', season: '2026-27', type: 'fte', role: 'Software Engineer', location: null, ctc_lpa: 12, base_lpa: null, stipend_pm: null, cgpa_cutoff: null, max_backlogs: null, deadline: null, source: 'Superset', branches: ['CS'] };

test('the same drive from two branches becomes one', () => {
  const { drives, conflicts } = mergeDrives([drive, { ...drive, company: 'example', role: 'software  engineer', branches: ['IT', 'CS'], cgpa_cutoff: 7 }]);
  assert.equal(drives.length, 1);
  assert.deepEqual(drives[0].branches, ['CS', 'IT']);
  assert.equal(drives[0].cgpa_cutoff, 7);
  assert.equal(conflicts.length, 0);
});

test('different figures are reported, different drives stay apart', () => {
  assert.equal(mergeDrives([drive, { ...drive, ctc_lpa: 14 }]).conflicts[0].field, 'ctc_lpa');
  assert.equal(mergeDrives([drive, { ...drive, type: 'internship' }, { ...drive, role: 'Analyst' }, { ...drive, season: '2025-26' }]).drives.length, 4);
});
