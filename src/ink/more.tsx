import { useEffect, useState } from 'react';
import { data, lpa, rupees, type Company } from './data';
import { extra, needs, type Criteria } from './extra';
import Logo, { slug } from './Logo';
import Select from './Select';
import { companyHref, PageHead, Section, Stats, transition } from './ui';

const known = new Set(data.companies.map((c) => c.name));

/** A company's logo and name, linked when we have a page for it. */
function Name({ name, children }: { name: string; children?: React.ReactNode }) {
  const inner = <><Logo name={name} /><span><b data-name={slug(name)}>{name}</b>{children && <small>{children}</small>}</span></>;
  return known.has(name) ? <a className="ik-name" href={companyHref(name)}>{inner}</a> : <span className="ik-name">{inner}</span>;
}

type Mine = { cgpa: string; tenth: string; twelfth: string; backlogs: string };
const EMPTY: Mine = { cgpa: '', tenth: '', twelfth: '', backlogs: '' };
const FIELDS = [['cgpa', 'Your CGPA', 10], ['tenth', '10th %', 100], ['twelfth', '12th %', 100], ['backlogs', 'Active backlogs', 20]] as const;
const LABEL = { yes: 'You meet it', no: 'Below the cut-off', ask: 'Add your marks', unknown: 'Cut-off not recorded' };
type Status = keyof typeof LABEL;

function check(c: Criteria, mine: Mine): Status {
  if (c.recorded === false) return 'unknown';
  const rules = [[c.cgpa, mine.cgpa], [c.tenth, mine.tenth], [c.twelfth, mine.twelfth]] as const;
  const short = rules.some(([need, have]) => need !== undefined && have !== '' && Number(have) < need);
  if (short || (c.backlogs !== undefined && Number(mine.backlogs || 0) > c.backlogs)) return 'no';
  return rules.some(([need, have]) => need !== undefined && have === '') ? 'ask' : 'yes';
}

const SAVED = 'vjti-marks';

export function EligibilityPage() {
  const [mine, setMine] = useState<Mine>(() => {
    try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(SAVED) ?? '{}') }; } catch { return EMPTY; }
  });
  const [only, setOnly] = useState<'all' | 'yes'>('all');
  useEffect(() => { try { localStorage.setItem(SAVED, JSON.stringify(mine)); } catch { /* private window */ } }, [mine]);
  const rows = extra.criteria.map((c) => ({ c, status: check(c, mine) }));
  const met = rows.filter((r) => r.status === 'yes').length;
  const entered = Object.values(mine).some(Boolean);
  const show = only === 'yes' ? rows.filter((r) => r.status === 'yes') : rows;
  return <>
    <PageHead title="Can I apply?" lead="Type your marks and see which recorded cut-offs you meet. Your marks stay in this browser and are not sent anywhere." />
    <section className="ik-wrap">
      <div className="ik-marks">
        {FIELDS.map(([key, label, max]) => <label key={key}>{label}
          <input type="number" inputMode="decimal" min="0" max={max} step="any" value={mine[key]} placeholder={key === 'backlogs' ? '0' : ''} onChange={(e) => setMine({ ...mine, [key]: e.target.value })} />
        </label>)}
      </div>
      <p className="ik-readout" aria-live="polite">{entered ? <><b>{met} of {rows.length}</b> recorded openings are within your marks</> : <><b>{rows.length}</b> openings have their rules recorded so far</>}</p>
      <div className="ik-toggle" role="group" aria-label="Show">
        <button type="button" aria-pressed={only === 'all'} onClick={() => transition(() => setOnly('all'))}>All</button>
        <button type="button" aria-pressed={only === 'yes'} onClick={() => transition(() => setOnly('yes'))}>Only ones I meet</button>
      </div>
      <ul className="ik-table">
        {show.map(({ c, status }) => <li key={c.company + c.role}>
          <Name name={c.company}>{c.role}, {c.type.toLowerCase()}{c.stipend ? `, ${c.stipend}` : ''}</Name>
          <span className="ik-mid">{c.recorded === false ? '' : needs(c) || 'No marks cut-off listed'}{c.branches && `. ${c.branches.join(', ')}`}</span>
          <span className={`ik-status ${status}`}>{entered || status === 'unknown' ? LABEL[status] : ''}</span>
        </li>)}
      </ul>
      {!show.length && <p className="ik-empty">None yet. Fill all your marks, or switch back to All.</p>}
      <p className="ik-note">Only marks and backlog rules are checked, not which branches may apply. Always confirm on the official listing.</p>
    </section>
  </>;
}

export function InternsPage() {
  const s = extra.summer;
  const max = Math.max(...s.branches.map((b) => b.count), 1);
  return <>
    <PageHead title={`${s.batch} batch summer internships.`} lead="Internships recorded so far for the next batch. Company counts below 3 are not shown." />
    <section className="ik-wrap"><Stats items={[
      { value: s.total, label: 'Internships recorded' },
      { value: s.median, prefix: '₹', label: 'Median monthly stipend' },
      { value: s.highest, prefix: '₹', label: 'Highest monthly stipend' },
    ]} /></section>
    <Section title="Companies">
      <ul className="ik-table">
        {s.companies.map((c) => <li key={c.name}>
          <Name name={c.name}>{[c.month, c.interns === null ? 'fewer than 3 interns' : `${c.interns} interns`].filter(Boolean).join(', ')}</Name>
          <span className="ik-mid">{c.branches.join(', ')}</span>
          <span className="ik-num ik-pay">{c.stipend === null ? 'Not shared' : rupees(c.stipend)}</span>
        </li>)}
      </ul>
    </Section>
    <Section title="By branch">
      <ul className="ik-chart ik-bars" data-grow>
        {s.branches.map((b) => <li key={b.name}><span>{b.name}</span><span className="ik-track"><span className="ik-fill" style={{ width: `${b.count / max * 100}%` }} /></span><b className="ik-num">{b.count}</b></li>)}
      </ul>
    </Section>
  </>;
}

const pay = (c: Company) => c.ctc === null ? 'Not shared' : `${c.many ? 'up to ' : ''}${lpa(c.ctc)} LPA`;
const ROWS: [string, (c: Company) => React.ReactNode][] = [
  ['Package', pay],
  ['Internship stipend', (c) => c.stipend === null ? 'Not shared' : `${rupees(c.stipend)} a month`],
  ['Placement offers', (c) => c.offers ?? 'Hidden below 3'],
  ['Roles', (c) => c.roles.join('; ') || 'Not shared'],
  ['Locations', (c) => c.places.join('; ') || 'Not shared'],
  ['Cut-off', (c) => { const x = extra.criteria.find((y) => y.company === c.name); return x && x.recorded !== false ? needs(x) || 'No marks cut-off listed' : 'Not recorded'; }],
];

export function ComparePage() {
  const list = [...data.companies].sort((a, b) => a.name.localeCompare(b.name));
  const top = [...data.companies].sort((a, b) => (b.ctc ?? 0) - (a.ctc ?? 0));
  const [a, setA] = useState(top[0].name);
  const [b, setB] = useState(top[1].name);
  const find = (name: string) => data.companies.find((c) => c.name === name)!;
  const select = (value: string, set: (v: string) => void, label: string) =>
    <Select label={label} value={value} onChange={set} options={list.map((c) => ({ value: c.name, label: c.name }))} />;
  return <>
    <PageHead title="Two companies, side by side." lead="Pick any two." />
    <section className="ik-wrap">
      <div className="ik-chart ik-compare">
        <div className="ik-compare-row head"><span />{select(a, setA, 'First company')}{select(b, setB, 'Second company')}</div>
        {ROWS.map(([label, get]) => <div className="ik-compare-row" key={label}><span>{label}</span><b>{get(find(a))}</b><b>{get(find(b))}</b></div>)}
      </div>
    </section>
  </>;
}

export function GapsPage() {
  const groups: [string, Company[]][] = [
    ['No package or stipend', data.companies.filter((c) => c.ctc === null && c.stipend === null)],
    ['No role', data.companies.filter((c) => !c.roles.length)],
    ['No eligibility rules', data.companies.filter((c) => !extra.criteria.some((x) => x.company === c.name && x.recorded !== false))],
  ];
  const [on, setOn] = useState(0);
  return <>
    <PageHead title="What we are missing." lead={import.meta.env.DEV ? 'If you have one of these from an official notice, send it in. It is checked before it appears.' : 'Figures that have not been shared yet, by company.'} />
    <section className="ik-wrap">
      {/* The correction form is not part of the public build yet. */}
      {import.meta.env.DEV && <p><a className="ik-btn solid" href="/correction.html">Send a figure</a></p>}
      <div className="ik-toggle" role="group" aria-label="Missing">{groups.map(([label, list], i) => <button type="button" key={label} aria-pressed={on === i} onClick={() => transition(() => setOn(i))}>{label} ({list.length})</button>)}</div>
      <p className="ik-chips">{groups[on][1].map((c) => <a key={c.name} href={companyHref(c.name)}>{c.name}</a>)}</p>
    </section>
  </>;
}
