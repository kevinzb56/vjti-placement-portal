import { data, lpa, rupees } from './data';
import { extra } from './extra';
import GlassFolder, { type ArtRecipe, type FolderFile } from './GlassFolder';
import { companyHref } from './ui';

// Mostly black and graphite, with a single orange vein.
const INK: ArtRecipe = { style: 'marble', colors: ['#060607', '#161618', '#2b2b2f', '#4a4a50', '#1a1a1d', '#c8481c'], scale: 0.65, warp: 3, angle: -0.5, gloss: 0.5, veins: 0.55 };

const top = (key: 'ctc' | 'stipend') => data.companies.filter((c) => c[key] !== null).sort((a, b) => b[key]! - a[key]!).slice(0, 3);
const month = (v: number) => `${rupees(v)}/mo`;

// Files are dealt back to front, so the list is reversed to put the highest one on top.
const folders: { label: string; meta: string; files: FolderFile[]; all: [string, string]; seed: number }[] = [
  {
    label: '2027 placements', meta: `${data.fte.offers} offers`, seed: 3, all: ['#/companies', 'See all companies'],
    files: top('ctc').map((c) => ({ name: c.name, meta: `${lpa(c.ctc!)} LPA`, href: companyHref(c.name) })).reverse(),
  },
  {
    label: '2027 internships', meta: `${data.internship.offers} offers`, seed: 11, all: ['#/pay', 'See all stipends'],
    files: top('stipend').map((c) => ({ name: c.name, meta: month(c.stipend!), href: companyHref(c.name) })).reverse(),
  },
  {
    label: `${extra.summer.batch} internships`, meta: `${extra.summer.total} interns`, seed: 7, all: ['#/interns', `See the ${extra.summer.batch} batch`],
    files: extra.summer.companies.filter((c) => c.stipend !== null).slice(0, 3).map((c) => ({ name: c.name, meta: month(c.stipend!), href: '#/interns' })).reverse(),
  },
];

export default function Seasons() {
  return <div className="ik-folders">
    {folders.map((f, i) => <div key={f.label}>
      <GlassFolder label={f.label} meta={f.meta} files={f.files} tone="dark" art={INK} seed={f.seed} action="none" width={300} appearDelay={i * 120} />
      <a href={f.all[0]}>{f.all[1]}</a>
    </div>)}
  </div>;
}
