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
// publish it by accident. Builds always carry the made-up sample as the fallback.
const local: Record<string, unknown> = import.meta.env.DEV
  ? import.meta.glob('../data/placements.local.json', { eager: true, import: 'default' })
  : {};

export let data = (Object.values(local)[0] ?? sample) as Data;

export const lpa = (n: number) => `${+n.toFixed(2)}`;
export const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const dateLabel = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
export let updatedLabel = dateLabel(data.updated);

/* Replaces the fallback with the database figures, if the endpoint gives them. Call it before
   importing anything that reads `data`. A closed, missing or slow endpoint leaves the fallback. */
export async function loadData() {
  const project = import.meta.env.VITE_SUPABASE_URL;
  const address = import.meta.env.VITE_DATA_URL ?? (project && `${project}/functions/v1/public-data`);
  if (!address) return;
  try {
    const res = await fetch(address, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return;
    const next = await res.json() as Data;
    if (!next.companies?.length || !(next.branches?.length >= 2)) return;
    data = next;
    updatedLabel = dateLabel(next.updated);
  } catch {
    // Offline or unreachable: the fallback stays.
  }
}
