import { flushSync } from 'react-dom';
import { slug } from './Logo';

type Named = [Element | null, string][];

/* Runs a change as a view transition: the page cross-fades, and elements given the same name
   before and after glide from one place to the other. Plain update where unsupported. */
export function transition(update: () => void, named: () => Named = () => []) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { flushSync(update); return; }
  const used: HTMLElement[] = [];
  const clear = () => used.splice(0).forEach((el) => el.style.removeProperty('view-transition-name'));
  const tag = () => named().forEach(([el, name]) => { if (el instanceof HTMLElement) { el.style.setProperty('view-transition-name', name); used.push(el); } });
  tag();
  const run = document.startViewTransition(() => { clear(); flushSync(update); tag(); });
  run.finished.finally(clear);
}

export function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((w, i) => <span className="ik-w" key={i}><span>{w}</span>{' '}</span>)}</>;
}

export const companyHref = (name: string) => `#/companies/${slug(name)}`;

export const format = (v: number, decimals = 0) => decimals ? String(+v.toFixed(decimals)) : Math.round(v).toLocaleString('en-IN');

export type Stat = { value: number | null; decimals?: number; prefix?: string; suffix?: string; label: string };

export function Stats({ items }: { items: Stat[] }) {
  return <div className="ik-stats">{items.map((s) => <div className="ik-stat" key={s.label}>
    <b className={s.value === null ? 'none' : undefined}>{s.value === null ? 'Not shared' : <>{s.prefix}<span data-count={s.value} data-decimals={s.decimals ?? 0}>{format(s.value, s.decimals)}</span><small>{s.suffix}</small></>}</b>
    <span>{s.label}</span>
  </div>)}</div>;
}

export function Section({ title, more, children }: { title: string; more?: [string, string]; children: React.ReactNode }) {
  return <section className="ik-wrap ik-section">
    <div className="ik-section-head">
      <h2 className="ik-h2"><Words text={title} /></h2>
      {more && <a className="ik-btn" href={more[0]}>{more[1]}</a>}
    </div>
    {children}
  </section>;
}

export function PageHead({ title, lead }: { title: string; lead: string }) {
  return <header className="ik-wrap ik-page-head">
    <h1 className="ik-h2 ik-page-title"><Words text={title} /></h1>
    <p>{lead}</p>
  </header>;
}
