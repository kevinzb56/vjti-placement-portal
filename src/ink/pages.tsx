import { useState } from 'react';
import Aperture from './Aperture';
import { data, lpa, rupees, type Company } from './data';
import { BranchChart, PayChart, Routes, Timeline } from './charts';
import Companies from './Companies';
import Logo, { slug } from './Logo';
import RateGrid from './RateGrid';
import Recap from './Recap';
import Seasons from './Seasons';
import Select from './Select';
import DotPlot from './DotPlot';
import { extra, needs } from './extra';
import { companyHref, PageHead, Section, Stats, Words, type Stat } from './ui';

const byPay = data.companies.filter((c) => c.ctc !== null).sort((a, b) => b.ctc! - a.ctc!);
const byStipend = data.companies.filter((c) => c.stipend !== null).sort((a, b) => b.stipend! - a.stipend!);

const SEASON: Stat[] = [
  { value: data.fte.offers, label: 'Placement and PPO offers' },
  { value: data.internship.offers, label: 'Internship offers' },
  { value: data.fte.median, decimals: 2, suffix: ' LPA', label: `Median package, from ${data.fte.known} offers` },
  { value: data.fte.average, decimals: 2, suffix: ' LPA', label: 'Average package' },
  { value: data.fte.highest, decimals: 1, suffix: ' LPA', label: 'Highest package' },
  { value: data.internship.median, prefix: '₹', label: `Median monthly stipend, from ${data.internship.known} offers` },
];

function Ranking({ rows, value }: { rows: Company[]; value: (c: Company) => number }) {
  const max = rows.length ? value(rows[0]) : 1;
  return <ol className="ik-top">{rows.map((c) => <li key={c.name}>
    <span className="ik-top-fill" style={{ width: `${value(c) / max * 100}%` }} />
    <a className="ik-top-row" href={companyHref(c.name)}><Logo name={c.name} /><b data-name={slug(c.name)}>{c.name}</b><span className="ik-num">{value(c) > 1000 ? `${rupees(value(c))} a month` : `${lpa(value(c))} LPA`}</span></a>
  </li>)}</ol>;
}

export function Home() {
  const [recap, setRecap] = useState(false);
  return <>
    <Aperture>
      <p>Who came to VJTI, what they offered and how each of the nine branches did in the 2027 season.</p>
      <div><a className="ik-btn solid" href="#/companies">Browse companies</a><a className="ik-btn" href="#/eligibility">Can I apply?</a><button type="button" className="ik-btn" onClick={() => setRecap(true)}>Play the recap</button></div>
      {data.sample && <p className="ik-note">Showing made-up sample data.</p>}
    </Aperture>
    {recap && <Recap onClose={() => setRecap(false)} />}

    <Section title="Open a season">
      <Seasons />
    </Section>

    <Section title="The season in numbers">
      <Stats items={SEASON} />
      <p className="ik-note">An offer is not a student: one person can hold more than one.</p>
    </Section>

    <Section title="Top packages" more={['#/companies', `All ${data.companies.length} companies`]}>
      <Ranking rows={byPay.slice(0, 6)} value={(c) => c.ctc!} />
    </Section>

    <Section title="Where the pay lands" more={['#/pay', 'All pay figures']}>
      <PayChart />
    </Section>

    {data.timeline.points.length > 0 && <Section title="When the offers came" more={['#/offers', 'How offers arrived']}>
      <Timeline />
    </Section>}
  </>;
}

export function CompaniesPage() {
  return <>
    <PageHead title="Every company, one list." lead="Search by name, role or city. Open a company to see everything we know about it." />
    <section className="ik-wrap ik-section flush"><Companies /></section>
  </>;
}

export function CompanyPage({ id }: { id: string }) {
  const c = data.companies.find((x) => slug(x.name) === id);
  if (!c) return <PageHead title="No company here." lead="This link does not match a company. Go to Companies to search the list." />;
  const hired = data.branches.flatMap((b) => b.recruiters.filter((r) => r.name === c.name).map((r) => ({ branch: b.name, offers: r.offers })));
  const near = c.ctc === null ? [] : byPay.filter((x) => x.name !== c.name).sort((a, b) => Math.abs(a.ctc! - c.ctc!) - Math.abs(b.ctc! - c.ctc!)).slice(0, 4);
  const list = [...data.companies].sort((a, b) => a.name.localeCompare(b.name));
  const at = list.findIndex((x) => x.name === c.name);
  const prev = list[(at - 1 + list.length) % list.length], next = list[(at + 1) % list.length];
  const criteria = extra.criteria.filter((x) => x.company === c.name);
  const summer = extra.summer.companies.find((x) => x.name === c.name);
  return <>
    <header className="ik-wrap ik-page-head">
      <a className="ik-back" href="#/companies">All companies</a>
      <div className="ik-company-name"><Logo name={c.name} /><h1 className="ik-h2 ik-page-title" data-name={slug(c.name)}>{c.name}</h1></div>
    </header>
    <section className="ik-wrap">
      <Stats items={[
        { value: c.ctc, decimals: 2, suffix: ' LPA', label: c.many ? 'Highest package' : 'Package' },
        { value: c.stipend, prefix: '₹', label: 'Internship stipend a month' },
        { value: c.offers, label: c.offers === null ? 'Placement offers (hidden below 3)' : 'Placement offers' },
      ]} />
    </section>
    <Section title="What we know">
      <dl className="ik-facts ik-chart">
        <div><dt>Roles</dt><dd>{c.roles.join('; ') || 'Not shared yet'}</dd></div>
        <div><dt>Locations</dt><dd>{c.places.join('; ') || 'Not shared yet'}</dd></div>
        <div><dt>Branches that got 3 or more offers</dt><dd>{hired.length ? hired.map((h) => `${h.branch} (${h.offers})`).join(', ') : 'Not shown'}</dd></div>
        <div><dt>Where this came from</dt><dd>{c.from.join(', ')}</dd></div>
      </dl>
    </Section>
    {(criteria.length > 0 || summer) && <Section title="Who could apply">
      <dl className="ik-facts ik-chart">
        {criteria.map((x) => <div key={x.role}><dt>{x.role} ({x.type.toLowerCase()})</dt><dd>{x.recorded === false ? 'Cut-off not recorded' : needs(x) || 'No marks cut-off listed'}</dd></div>)}
        {summer && <div><dt>{extra.summer.batch} batch summer internship</dt><dd>{summer.stipend === null ? 'Stipend not shared' : `${rupees(summer.stipend)} a month`}{summer.month && `, ${summer.month}`}</dd></div>}
      </dl>
    </Section>}
    {near.length > 0 && <Section title="Similar packages"><Ranking rows={near.sort((a, b) => b.ctc! - a.ctc!)} value={(x) => x.ctc!} /></Section>}
    <nav className="ik-wrap ik-pager" aria-label="More companies">
      <a href={companyHref(prev.name)}><small>Previous</small>{prev.name}</a>
      <a href={companyHref(next.name)}><small>Next</small>{next.name}</a>
    </nav>
  </>;
}

export function PayPage() {
  return <>
    <PageHead title="What companies pay." lead="Medians and averages use only offers that have a recorded figure." />
    <section className="ik-wrap"><Stats items={[
      SEASON[2], SEASON[3], SEASON[4],
      SEASON[5],
      { value: data.internship.average, prefix: '₹', label: 'Average monthly stipend' },
      { value: data.internship.highest, prefix: '₹', label: 'Highest monthly stipend' },
    ]} /></section>
    <Section title="The spread"><PayChart /></Section>
    <Section title="Every company on one line"><DotPlot /></Section>
    <Section title="Top packages"><Ranking rows={byPay.slice(0, 15)} value={(c) => c.ctc!} /></Section>
    <Section title="Top stipends"><Ranking rows={byStipend.slice(0, 10)} value={(c) => c.stipend!} /></Section>
  </>;
}

function Compare() {
  const [a, setA] = useState(data.branches[0].name);
  const [b, setB] = useState(data.branches[1].name);
  const pick = (name: string) => data.branches.find((x) => x.name === name)!;
  const pay = (v: number | null) => v === null ? 'Too few' : `${lpa(v)} LPA`;
  const rows: [string, (x: typeof data.branches[number]) => string | number][] = [
    ['Placement offers', (x) => x.offers], ['Median package', (x) => pay(x.median)], ['Average package', (x) => pay(x.average)],
    ['Internship offers', (x) => x.internships ?? 'Too few'], ['Hired the most', (x) => x.recruiters[0]?.name ?? 'Not shown'],
  ];
  const select = (value: string, set: (v: string) => void, label: string) =>
    <Select label={label} value={value} onChange={set} options={data.branches.map((x) => ({ value: x.name, label: x.name }))} />;
  return <div className="ik-chart ik-compare">
    <div className="ik-compare-row head"><span />{select(a, setA, 'First branch')}{select(b, setB, 'Second branch')}</div>
    {rows.map(([label, get]) => <div className="ik-compare-row" key={label}><span>{label}</span><b>{get(pick(a))}</b><b>{get(pick(b))}</b></div>)}
  </div>;
}

export function BranchesPage() {
  return <>
    <PageHead title="Nine branches, side by side." lead="Rank them, open one, or put two next to each other." />
    <Section title="Ranking"><BranchChart /></Section>
    {extra.rates.length > 0 && <Section title="How much of each branch is placed">
      <RateGrid />
      <p className="ik-note">From the batch record, which counts each student once. It has no placements listed for Mechanical, Production, Civil or Textile, so they are left out.</p>
    </Section>}
    <Section title="Compare two"><Compare /></Section>
  </>;
}

export function OffersPage() {
  return <>
    <PageHead title={data.timeline.points.length ? 'When and how offers came.' : 'How offers came.'} lead="Where each placement offer came from, as far as it is recorded." />
    {data.timeline.points.length > 0 && <Section title="Month by month"><Timeline /></Section>}
    <Section title="How they came"><Routes /></Section>
  </>;
}

export function AboutPage() {
  return <>
    <PageHead title="How this is counted." lead="An unofficial record, built by students for the 2027 batch." />
    <section className="ik-wrap ik-section ik-about">
      <div>
        <article><h3>Sources</h3><p>The batch offers sheet, Superset listings seen by one branch, and companies that wrote by email. A listing on Superset does not mean anyone was hired.</p></article>
        <article><h3>Figures</h3><p>Median and average use only offers with a recorded figure. A median stipend of {data.internship.median === null ? 'this kind' : rupees(data.internship.median)} means half the recorded stipends are at or above it.</p></article>
        <article><h3>Privacy</h3><p>No student names, numbers, emails or gender. Any group smaller than {data.k} is not counted out.</p></article>
      </div>
      <p><a className="ik-btn" href="#/gaps">Help fill missing figures</a></p>
      <p className="ik-note">Company names and logos belong to their owners and are shown only to identify each company.</p>
    </section>
  </>;
}
