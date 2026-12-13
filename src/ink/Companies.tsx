import { useEffect, useState } from 'react';
import { data, lpa, rupees, type Company } from './data';
import Logo, { slug } from './Logo';
import Select from './Select';
import { companyHref, transition } from './ui';

const FILTERS = [['', 'All'], ['pay', 'With package']] as const;
const PAGE = 24;
const CITIES = [...new Set(data.companies.flatMap((c) => c.places))]
  .map((place) => [place, data.companies.filter((c) => c.places.includes(place)).length] as const)
  .filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([place]) => place);

const money = (c: Company) => c.ctc !== null ? `${c.many ? 'up to ' : ''}${lpa(c.ctc)} LPA` : c.stipend !== null ? `${rupees(c.stipend)} a month` : null;

// Rows on screen get a name for the length of a change, so they slide to their new place.
const rows = () => [...document.querySelectorAll<HTMLElement>('[data-row]')].slice(0, PAGE).map((el): [Element, string] => [el, `row-${el.dataset.row}`]);
const smooth = (update: () => void) => transition(update, rows);

export default function Companies() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('pay');
  const [view, setView] = useState<'list' | 'cards'>('list');
  const [shown, setShown] = useState(PAGE);
  const query = q.trim().toLowerCase();
  const list = data.companies
    .filter((c) => (!filter || c.ctc !== null) && (!city || c.places.includes(city)) && (!query || [c.name, ...c.roles, ...c.places].join(' ').toLowerCase().includes(query)))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'offers' ? (b.offers ?? 0) - (a.offers ?? 0) || a.name.localeCompare(b.name) : (b.ctc ?? 0) - (a.ctc ?? 0) || a.name.localeCompare(b.name));
  useEffect(() => setShown(PAGE), [q, filter, city, sort]);
  return <>
    <div className="ik-tools">
      <input id="ik-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company, role or city" aria-label="Search companies" />
      {CITIES.length > 0 && <Select label="Location" value={city} onChange={(v) => smooth(() => setCity(v))}
        options={[{ value: '', label: 'Any location' }, ...CITIES.map((c) => ({ value: c, label: c }))]} />}
      <Select label="Sort" value={sort} onChange={(v) => smooth(() => setSort(v))}
        options={[{ value: 'pay', label: 'Top package' }, { value: 'offers', label: 'Most offers' }, { value: 'name', label: 'Name' }]} />
      <a className="ik-btn" href="#/compare">Compare two</a>
    </div>
    <div className="ik-filters">
      <div className="ik-toggle" role="group" aria-label="Filter companies">{FILTERS.map(([id, label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => smooth(() => setFilter(id))}>{label}</button>)}</div>
      <div className="ik-toggle" role="group" aria-label="Layout">
        <button type="button" aria-pressed={view === 'list'} onClick={() => smooth(() => setView('list'))}>List</button>
        <button type="button" aria-pressed={view === 'cards'} onClick={() => smooth(() => setView('cards'))}>Cards</button>
      </div>
    </div>
    <p className="ik-note" aria-live="polite">{list.length} of {data.companies.length} companies</p>
    <ul className={view === 'list' ? 'ik-table ik-list' : 'ik-cards'}>
      {list.slice(0, shown).map((c) => <li key={c.name} data-row={slug(c.name)}>
        <a href={companyHref(c.name)}>
          <Logo name={c.name} />
          <b data-name={slug(c.name)}>{c.name}</b>
          <small>{c.roles[0] ?? 'Role not shared yet'}</small>
          {view === 'list' && <small className="ik-where">{c.places.slice(0, 2).join(', ')}</small>}
          <span className={money(c) ? 'ik-num' : 'ik-num none'}>{money(c) ?? 'Package not shared'}</span>
        </a>
      </li>)}
    </ul>
    {!list.length && <p className="ik-empty">No company matches that. Try a shorter name or clear the filter.</p>}
    {shown < list.length && <button type="button" className="ik-btn" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button>}
  </>;
}
