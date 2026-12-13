import { useEffect, useRef, useState } from 'react';

export type Option = { value: string; label: string };

/* A dropdown drawn by the site, so the open list matches the rest of the page.
   Arrows move, Enter picks, Escape closes; long lists get a search box. */
export default function Select({ value, options, onChange, label }: { value: string; options: Option[]; onChange: (v: string) => void; label: string }) {
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [on, setOn] = useState(0);
  const long = options.length > 12;
  const shown = options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()));
  const current = options.find((o) => o.value === value);

  const show = () => { setQ(''); setOn(Math.max(options.findIndex((o) => o.value === value), 0)); setOpen(true); };
  const close = () => { setOpen(false); button.current?.focus(); };
  const pick = (v: string) => { close(); if (v !== value) onChange(v); };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    if (!long) list.current?.focus();
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  useEffect(() => { if (open) list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }, [open, on]);

  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (shown.length) setOn((on + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
    } else if (e.key === 'Enter' || (e.key === ' ' && !long)) {
      e.preventDefault();
      if (shown[on]) pick(shown[on].value);
    } else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return <div className={`ik-select ${open ? 'open' : ''}`} ref={root}>
    <button type="button" ref={button} aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${current?.label}`} onClick={() => (open ? setOpen(false) : show())}
      onKeyDown={(e) => { if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); show(); } }}>
      <span>{current?.label}</span>
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" /></svg>
    </button>
    {open && <div className="ik-menu">
      {long && <input autoFocus type="search" value={q} onChange={(e) => { setQ(e.target.value); setOn(0); }} onKeyDown={keys} placeholder="Type to find" aria-label={`Find in ${label}`} />}
      <ul ref={list} role="listbox" aria-label={label} tabIndex={-1} onKeyDown={long ? undefined : keys}>
        {shown.map((o, i) => <li key={o.value} role="option" aria-selected={o.value === value} className={i === on ? 'on' : ''} onPointerMove={() => setOn(i)} onClick={() => pick(o.value)}>{o.label}</li>)}
      </ul>
      {!shown.length && <p>Nothing matches.</p>}
    </div>}
  </div>;
}
