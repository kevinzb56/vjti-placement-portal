import { useEffect, useRef, useState } from 'react';
import { data, lpa } from './data';
import Logo from './Logo';
import { companyHref } from './ui';

const best = [...data.companies].sort((a, b) => (b.ctc ?? 0) - (a.ctc ?? 0));
const RECENT = 'vjti-recent';
const recent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]'); } catch { return []; } };

function Marked({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query) : -1;
  return at < 0 ? <>{text}</> : <>{text.slice(0, at)}<mark>{text.slice(at, at + query.length)}</mark>{text.slice(at + query.length)}</>;
}

export default function Palette({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState('');
  const [on, setOn] = useState(0);
  const go = (name: string) => {
    try { localStorage.setItem(RECENT, JSON.stringify([name, ...recent().filter((n) => n !== name)].slice(0, 4))); } catch { /* private window */ }
    window.location.hash = companyHref(name);
    onClose();
  };
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  const query = q.trim().toLowerCase();
  const seen = recent().flatMap((n) => best.filter((c) => c.name === n));
  const list = (query
    ? best.filter((c) => [c.name, ...c.roles, ...c.places].join(' ').toLowerCase().includes(query))
    : [...seen, ...best.filter((c) => !seen.includes(c))]).slice(0, 7);
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (list.length) setOn((on + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length);
    }
    if (e.key === 'Enter' && list[on]) go(list[on].name);
  };
  return <dialog ref={ref} className="ik-dialog ik-palette" aria-label="Search companies" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div>
      <input autoFocus type="search" value={q} onChange={(e) => { setQ(e.target.value); setOn(0); }} onKeyDown={keys} placeholder="Search company, role or city" aria-label="Search companies" />
      {!query && seen.length > 0 && <p className="ik-note">Recently opened first</p>}
      <ul>{list.map((c, i) => <li key={c.name}><button type="button" className={i === on ? 'on' : ''} onMouseEnter={() => setOn(i)} onClick={() => go(c.name)}>
        <Logo name={c.name} />
        <span><Marked text={c.name} query={query} /></span>
        {c.ctc !== null && <b className="ik-num">{c.many ? 'up to ' : ''}{lpa(c.ctc)} LPA</b>}
      </button></li>)}</ul>
      {!list.length && <p className="ik-empty">No company matches that. Try a shorter name.</p>}
    </div>
  </dialog>;
}
