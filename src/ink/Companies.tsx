import { useEffect, useRef, useState } from 'react';
import { data, lpa, rupees, type Company } from './data';

const FILTERS = [['', 'All'], ['pay', 'With package'], ['Superset', 'Superset'], ['Offers sheet', 'Offers sheet'], ['Email', 'Email']] as const;
const PAGE = 24;

const money = (c: Company) => c.ctc !== null ? `${c.many ? 'up to ' : ''}${lpa(c.ctc)} LPA` : c.stipend !== null ? `${rupees(c.stipend)} a month` : null;

function Detail({ company, onClose }: { company: Company; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  const rows: [string, string][] = [
    ['Package', company.ctc !== null ? `${company.many ? 'Up to ' : ''}${lpa(company.ctc)} LPA` : 'Not shared yet'],
    ['Internship stipend', company.stipend !== null ? `${rupees(company.stipend)} a month` : 'Not shared yet'],
    ['Roles', company.roles.join('; ') || 'Not shared yet'],
    ['Locations', company.places.join('; ') || 'Not shared yet'],
    ['Placement offers', company.offers !== null ? String(company.offers) : 'Not shown'],
    ['Where this came from', company.from.join(', ')],
  ];
  return <dialog ref={ref} className="ik-dialog" aria-labelledby="ik-co" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div>
      <header><h3 id="ik-co">{company.name}</h3><button type="button" onClick={onClose} aria-label="Close">×</button></header>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  </dialog>;
}

export default function Companies() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState('pay');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<Company | null>(null);
  const query = q.trim().toLowerCase();
  const list = data.companies
    .filter((c) => (!filter || (filter === 'pay' ? c.ctc !== null : c.from.includes(filter))) && (!query || [c.name, ...c.roles, ...c.places].join(' ').toLowerCase().includes(query)))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'offers' ? (b.offers ?? 0) - (a.offers ?? 0) || a.name.localeCompare(b.name) : (b.ctc ?? 0) - (a.ctc ?? 0) || a.name.localeCompare(b.name));
  useEffect(() => setShown(PAGE), [q, filter, sort]);
  return <>
    <div className="ik-tools">
      <input id="ik-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company, role or city" aria-label="Search companies" />
      <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort companies">
        <option value="pay">Highest package</option>
        <option value="offers">Most offers</option>
        <option value="name">Name</option>
      </select>
    </div>
    <div className="ik-toggle" role="group" aria-label="Filter companies">{FILTERS.map(([id, label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>
    <p className="ik-note" aria-live="polite">{list.length} of {data.companies.length} companies</p>
    <ul className="ik-cards" key={`${filter}-${sort}`}>
      {list.slice(0, shown).map((c, i) => <li key={c.name} style={{ '--d': `${(i % PAGE) * 25}ms` } as React.CSSProperties}>
        <button type="button" onClick={() => setOpen(c)} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`); }}>
          <b>{c.name}</b>
          <small>{c.roles[0] ?? 'Role not shared yet'}</small>
          <span className={money(c) ? 'ik-num' : 'ik-num none'}>{money(c) ?? 'Package not shared'}</span>
        </button>
      </li>)}
    </ul>
    {!list.length && <p className="ik-empty">No company matches that. Try a shorter name or clear the filter.</p>}
    {shown < list.length && <button type="button" className="ik-btn" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button>}
    {open && <Detail company={open} onClose={() => setOpen(null)} />}
  </>;
}
