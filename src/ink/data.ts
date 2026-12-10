import sample from '../data/placements.sample.json';

export type Band = { label: string; count: number };
export type Stats = { offers: number; known: number; median: number | null; average: number | null; highest: number | null };
export type Branch = {
  name: string; offers: number; known: number; median: number | null; average: number | null;
  internships: number | null; recruiters: { name: string; offers: number }[];
};
export type Company = {
  name: string; roles: string[]; places: string[]; from: string[];
  ctc: number | null; many: boolean; stipend: number | null; offers: number | null;
};
export type Data = {
  sample: boolean; updated: string; k: number;
  fte: Stats; internship: Stats; payBands: Band[]; stipendBands: Band[];
  branches: Branch[]; timeline: { points: Band[]; undated: number }; routes: Band[]; companies: Company[];
};

// The real file is read by the dev server only, so a production build cannot
// publish it by accident. Builds always use the made-up sample.
const local: Record<string, unknown> = import.meta.env.DEV
  ? import.meta.glob('../data/placements.local.json', { eager: true, import: 'default' })
  : {};

export const data = (Object.values(local)[0] ?? sample) as Data;

export const lpa = (n: number) => `${+n.toFixed(2)}`;
export const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export const updatedLabel = new Date(`${data.updated}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
