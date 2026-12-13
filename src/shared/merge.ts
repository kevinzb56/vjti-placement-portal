/* The same drive often arrives twice, once from each branch that saw it. This joins them when
   company, season, type and role match. Where the two disagree on a figure, the first is kept
   and the disagreement is reported, so that a person can decide. */

export type Drive = {
  company: string; season: string; type: 'fte' | 'internship' | 'ppo';
  role: string | null; location: string | null;
  ctc_lpa: number | null; base_lpa: number | null; stipend_pm: number | null;
  cgpa_cutoff: number | null; max_backlogs: number | null; deadline: string | null;
  source: string | null; branches: string[];
};
export type Conflict = { company: string; role: string | null; field: keyof Drive; kept: unknown; other: unknown };

const FIELDS = ['location', 'ctc_lpa', 'base_lpa', 'stipend_pm', 'cgpa_cutoff', 'max_backlogs', 'deadline', 'source'] as const;

const plain = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const companyKey = (name: string) => plain(name).replace(/(?: (?:private|pvt|limited|ltd|llp|inc))+$/, '');

export function mergeDrives(input: Drive[]): { drives: Drive[]; conflicts: Conflict[] } {
  const found = new Map<string, Drive>();
  const conflicts: Conflict[] = [];
  for (const next of input) {
    const key = JSON.stringify([companyKey(next.company), next.season, next.type, plain(next.role ?? '')]);
    const have = found.get(key);
    if (!have) { found.set(key, { ...next, branches: [...new Set(next.branches)] }); continue; }
    have.branches = [...new Set([...have.branches, ...next.branches])];
    for (const field of FIELDS) {
      const a = have[field], b = next[field];
      if (b === null) continue;
      if (a === null) Object.assign(have, { [field]: b });
      // Location and source are wording, not figures, so a difference there is not worth a warning.
      else if (a !== b && field !== 'location' && field !== 'source') conflicts.push({ company: have.company, role: have.role, field, kept: a, other: b });
    }
  }
  return { drives: [...found.values()], conflicts };
}
