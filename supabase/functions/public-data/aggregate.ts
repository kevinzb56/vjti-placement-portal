/* Turns database rows into the `Data` object the site reads (src/ink/data.ts), with the same rules
   as scripts/build-data.py. No count of people below K leaves this file. No imports, so it runs
   both in Supabase and in Node tests. */

export const K = 3;
const BRANCHES = ['CS', 'IT', 'EXTC', 'Electronics', 'Electrical', 'Mechanical', 'Production', 'Civil', 'Textile'];
const UNKNOWN = 'Not confirmed';            // offers whose company is unclear: counted, never listed
const NOT_A_RECRUITER = new Set([UNKNOWN, 'ICICI']);

export type DriveRow = {
  type: 'fte' | 'internship' | 'ppo'; role: string | null; location: string | null; source: string | null;
  ctc_lpa: number | string | null; stipend_pm: number | string | null;
  first_offer_date?: string | null; on_campus?: boolean | null;   // requested from Kevin, not there yet
  companies: { name: string };
  drive_branches: { branch: string; offers: number | null }[];
};

const num = (v: unknown) => v === null || v === undefined || v === '' ? null : Number(v) || null;
const round = (n: number) => Math.round(n * 100) / 100;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const median = (v: number[]) => { const a = [...v].sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const unique = <T,>(list: T[]) => [...new Set(list)];

// One entry per (drive, branch) pair that has offers.
type Offer = { company: string; type: DriveRow['type']; branch: string; offers: number; ctc: number | null; stipend: number | null; date: string | null; onCampus: boolean | null };

const total = (list: Offer[]) => sum(list.map((o) => o.offers));

function stats(list: Offer[], pick: (o: Offer) => number | null) {
  const v = list.flatMap((o) => { const x = pick(o); return x === null ? [] : Array<number>(o.offers).fill(x); });
  const ok = v.length >= K;
  return { offers: total(list), known: ok ? v.length : 0, median: ok ? round(median(v)) : null,
    average: ok ? round(sum(v) / v.length) : null, highest: ok ? Math.max(...v) : null, values: v };
}

type Band = { label: string; count: number };

// Folds any band of 1 or 2 into its neighbour.
function fold(input: Band[]) {
  const out = input.map((b) => ({ ...b }));
  for (let i = 0; i < out.length;) {
    if (out[i].count > 0 && out[i].count < K && out.length > 1) {
      const a = i ? i - 1 : 0;
      out.splice(a, 2, { label: `${out[a].label} and ${out[a + 1].label}`, count: out[a].count + out[a + 1].count });
      i = 0;
    } else i++;
  }
  return out;
}

const PAY: [string, number, number][] = [['Under 8', 0, 8], ['8–10', 8, 10], ['10–12', 10, 12], ['12–15', 12, 15], ['15–20', 15, 20], ['20–30', 20, 30], ['30+', 30, Infinity]];
const STIPEND: [string, number, number][] = [['Under 20k', 0, 20000], ['20–30k', 20000, 30000], ['30–40k', 30000, 40000], ['40–60k', 40000, 60000], ['60k+', 60000, Infinity]];
const bands = (values: number[], edges: [string, number, number][]) =>
  fold(edges.map(([label, lo, hi]) => ({ label, count: values.filter((x) => x >= lo && x < hi).length })));

function timeline(list: Offer[]) {
  const names = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const by = new Map<string, number>();
  for (const o of list) if (o.date) by.set(o.date.slice(0, 7), (by.get(o.date.slice(0, 7)) ?? 0) + o.offers);
  const out = [...by].sort().map(([k, count]) => ({ label: names[Number(k.slice(5, 7)) - 1], count }));
  while (out.length > 1 && out[0].count < K * 3) {          // thin early months read as one point
    const first = out.shift()!;
    out[0] = { label: `Up to ${out[0].label}`, count: first.count + out[0].count };
  }
  const points = out.filter((p) => p.count >= K);
  return { points, undated: total(list) - sum(points.map((p) => p.count)) };
}

function routes(list: Offer[]) {
  const ppo = total(list.filter((o) => o.type === 'ppo'));
  const known = list.some((o) => o.onCampus !== null);
  const campus = total(list.filter((o) => o.type !== 'ppo' && o.onCampus === true));
  const rest = total(list) - ppo - campus;
  const parts = [
    ...(known ? [{ label: 'On campus', count: campus }] : []),
    { label: 'Pre-placement offer', count: ppo },
    { label: known ? 'Off campus or not recorded' : 'Other or not recorded', count: rest },
  ];
  return fold(parts.filter((p) => p.count > 0));
}

export function aggregate(drives: DriveRow[], today: string) {
  const offers: Offer[] = drives.flatMap((d) => d.drive_branches.flatMap((b) => !b.offers ? [] : [{
    company: d.companies.name, type: d.type, branch: b.branch, offers: b.offers, ctc: num(d.ctc_lpa), stipend: num(d.stipend_pm),
    date: d.first_offer_date ?? null, onCampus: d.on_campus ?? null,
  }]));
  const placements = offers.filter((o) => o.type !== 'internship');
  const internships = offers.filter((o) => o.type === 'internship');
  const fte = stats(placements, (o) => o.ctc);
  const intern = stats(internships, (o) => o.stipend);
  const plain = ({ values: _, ...s }: ReturnType<typeof stats>) => s;

  const branches = BRANCHES.flatMap((name) => {
    const f = placements.filter((o) => o.branch === name);
    const s = stats(f, (o) => o.ctc);
    if (s.offers > 0 && s.offers < K) return [];          // the row itself would show a count below K
    const i = total(internships.filter((o) => o.branch === name));
    const by = new Map<string, number>();
    for (const o of f) by.set(o.company, (by.get(o.company) ?? 0) + o.offers);
    const recruiters = [...by].filter(([n, c]) => c >= K && !NOT_A_RECRUITER.has(n))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6).map(([n, c]) => ({ name: n, offers: c }));
    return [{ name, offers: s.offers, known: s.known, median: s.median, average: s.average, internships: i >= K ? i : null, recruiters }];
  });

  const byCompany = new Map<string, DriveRow[]>();
  for (const d of drives) if (d.companies.name !== UNKNOWN) byCompany.set(d.companies.name, [...byCompany.get(d.companies.name) ?? [], d]);
  const companies = [...byCompany].map(([name, list]) => {
    // Drives without offer counts carry what the company announced; the others are the offers sheet.
    const listings = list.filter((d) => !d.drive_branches.some((b) => b.offers));
    const first = listings.length ? listings : list;
    const words = (key: 'role' | 'location') => unique(first.flatMap((d) => d[key]?.split('; ') ?? [])).filter(Boolean);
    const best = (key: 'ctc_lpa' | 'stipend_pm') => {
      const pick = (from: DriveRow[]) => from.flatMap((d) => num(d[key]) ?? []);
      const v = pick(listings).length ? pick(listings) : pick(list);
      return v.length ? Math.max(...v) : null;
    };
    const count = total(placements.filter((o) => o.company === name));
    return { name, roles: words('role'), places: words('location'), from: unique(first.flatMap((d) => d.source ?? [])).sort(),
      ctc: best('ctc_lpa'), many: unique(list.flatMap((d) => num(d.ctc_lpa) ?? [])).length > 1,
      stipend: best('stipend_pm'), offers: count >= K ? count : null };
  }).sort((a, b) => a.name.localeCompare(b.name));

  return { sample: false, updated: today, k: K, fte: plain(fte), internship: plain(intern),
    payBands: bands(fte.values, PAY), stipendBands: bands(intern.values, STIPEND),
    branches, timeline: timeline(placements), routes: routes(placements), companies };
}
