/* Data that sits beside the main `Data` contract: 2028 internships, eligibility criteria and what is new.
   Like data.ts, the real file is read by the dev server only; builds carry the made-up sample. */
import sample from '../data/extra.sample.json';

export type Criteria = {
  company: string; role: string; type: 'Internship' | 'Placement'; location?: string; stipend?: string; branches?: string[];
  cgpa?: number; tenth?: number; twelfth?: number; backlogs?: number; recorded?: boolean;
};
export type SummerCompany = { name: string; stipend: number | null; month: string | null; branches: string[]; interns: number | null };
export type Extra = {
  summer: { batch: number; total: number; median: number | null; highest: number; branches: { name: string; count: number }[]; companies: SummerCompany[] };
  criteria: Criteria[];
  rates: { name: string; strength: number; placed: number; interns: number | null }[];
};

const local: Record<string, unknown> = import.meta.env.DEV
  ? import.meta.glob('../data/extra.local.json', { eager: true, import: 'default' })
  : {};

export const extra = (Object.values(local)[0] ?? sample) as Extra;

export const needs = (c: Criteria) => [
  c.cgpa && `CGPA ${c.cgpa}`,
  c.tenth && `10th ${c.tenth}%`,
  c.twelfth && `12th ${c.twelfth}%`,
  c.backlogs === 0 && 'no backlogs',
].filter(Boolean).join(', ');
