import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { data, lpa, rupees } from './data';
import { extra } from './extra';
import Logo from './Logo';

const byPay = data.companies.filter((c) => c.ctc !== null).sort((a, b) => b.ctc! - a.ctc!);
const branches = [...data.branches].filter((b) => b.median !== null).sort((a, b) => b.median! - a.median!);
const names = byPay.slice(0, 40).map((c) => c.name);
const year = 2027;

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs up to the figure when the slide arrives. */
function Count({ to, decimals = 0, money = false }: { to: number; decimals?: number; money?: boolean }) {
  const [v, setV] = useState(() => (still() ? to : 0));
  useEffect(() => {
    if (still()) return;
    const from = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - from) / 1100);
      setV(to * (1 - (1 - p) ** 4));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <>{money ? rupees(v) : decimals ? String(+v.toFixed(decimals)) : Math.round(v)}</>;
}

const late = (i: number, step = 0.09): CSSProperties => ({ animationDelay: `${0.15 + i * step}s` });

type Slide = { tone: 'hot' | 'dark' | 'paper'; body: ReactNode };

function slides(): Slide[] {
  const { fte, internship } = data;
  const out: Slide[] = [];

  out.push({ tone: 'hot', body: <>
    <h2>This is your season.</h2>
    <strong className="ik-rc-huge"><Count to={data.companies.length} /></strong>
    <p>companies in {year}, so far</p>
    <div className="ik-rc-rain" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((row) => {
        const set = names.slice(row * 8, row * 8 + 8);
        return <div key={row}>{[...set, ...set].map((n, i) => <span key={i}>{n}</span>)}</div>;
      })}
    </div>
  </> });

  out.push({ tone: 'dark', body: <>
    <h2>Between them, they made</h2>
    <strong className="ik-rc-huge hit"><Count to={fte.offers} /></strong>
    <p>placement and pre-placement offers. One dot each.</p>
    <div className="ik-rc-dots" aria-hidden="true">{Array.from({ length: fte.offers }, (_, i) => <i key={i} style={{ animationDelay: `${0.3 + i * 0.004}s` }} />)}</div>
  </> });

  if (fte.median !== null && fte.highest !== null) {
    const marks = [['Median', fte.median], ...(fte.average === null ? [] : [['Average', fte.average]]), ['Highest', fte.highest]] as [string, number][];
    out.push({ tone: 'paper', body: <>
      <h2>The middle offer was</h2>
      <strong className="ik-rc-huge"><Count to={fte.median} decimals={2} /></strong>
      <p>lakh a year. Half were above it, half below.</p>
      <ul className="ik-rc-scale">
        {marks.map(([label, value], i) => <li key={label} style={late(i, 0.18)}>
          <span>{label}</span><b>{lpa(value)} LPA</b>
          <i><em style={{ width: `${(value / fte.highest!) * 100}%`, ...late(i, 0.18) }} /></i>
        </li>)}
      </ul>
    </> });
  }

  if (byPay.length >= 5) {
    const [first, ...rest] = byPay.slice(0, 5);
    out.push({ tone: 'dark', body: <>
      <h2>Your top packages</h2>
      <div className="ik-rc-winner">
        <Logo name={first.name} />
        <b>{first.name}</b>
        <span><Count to={first.ctc!} decimals={2} /> LPA</span>
      </div>
      <ol className="ik-rc-rank">{rest.map((c, i) => <li key={c.name} style={late(i + 2)}>
        <em>{i + 2}</em><Logo name={c.name} /><b>{c.name}</b><span>{lpa(c.ctc!)}</span>
      </li>)}</ol>
    </> });
  }

  if (branches.length >= 2) {
    const top = branches[0].median!;
    out.push({ tone: 'hot', body: <>
      <h2>{branches[0].name} led the branches</h2>
      <p>Median package in lakh a year</p>
      <ul className="ik-rc-bars">{branches.map((b, i) => <li key={b.name} style={late(i, 0.07)}>
        <i style={{ width: `${(b.median! / top) * 100}%`, ...late(i, 0.07) }} />
        <b>{b.name}</b><span>{lpa(b.median!)}</span>
      </li>)}</ul>
    </> });
  }

  out.push({ tone: 'paper', body: <>
    <h2>Internships counted too</h2>
    <strong className="ik-rc-huge"><Count to={internship.offers} /></strong>
    <p>internship offers</p>
    <div className="ik-rc-tiles">
      {internship.highest !== null && <div className="wide" style={late(1)}><b><Count to={internship.highest} money /></b><span>highest stipend a month</span></div>}
      {internship.median !== null && <div style={late(2)}><b>{rupees(internship.median)}</b><span>median stipend</span></div>}
      {internship.average !== null && <div style={late(3)}><b>{rupees(internship.average)}</b><span>average stipend</span></div>}
    </div>
  </> });

  out.push({ tone: 'dark', body: <>
    <h2>And the {extra.summer.batch} batch has started</h2>
    <strong className="ik-rc-huge hit"><Count to={extra.summer.total} /></strong>
    <p>summer interns already</p>
    <div className="ik-rc-tiles">
      <div className="wide" style={late(1)}><b><Count to={extra.summer.highest} money /></b><span>highest stipend a month</span></div>
    </div>
    <ul className="ik-rc-chips">{extra.summer.companies.slice(0, 9).map((c, i) => <li key={c.name} style={late(i + 2, 0.05)}>{c.name}</li>)}</ul>
  </> });

  // The last card holds everything, so one screenshot is enough to share.
  out.push({ tone: 'hot', body: <>
    <h2>VJTI {year}, in one card</h2>
    <dl className="ik-rc-sum">
      <div><dt>Companies</dt><dd>{data.companies.length}</dd></div>
      <div><dt>Offers</dt><dd>{fte.offers}</dd></div>
      {fte.median !== null && <div><dt>Median LPA</dt><dd>{lpa(fte.median)}</dd></div>}
      {fte.highest !== null && <div><dt>Highest LPA</dt><dd>{lpa(fte.highest)}</dd></div>}
      <div><dt>Internships</dt><dd>{internship.offers}</dd></div>
      {branches[0] && <div><dt>Top branch</dt><dd>{branches[0].name}</dd></div>}
    </dl>
    <ol className="ik-rc-rank">{byPay.slice(0, 3).map((c, i) => <li key={c.name} style={late(i)}>
      <em>{i + 1}</em><Logo name={c.name} /><b>{c.name}</b><span>{lpa(c.ctc!)}</span>
    </li>)}</ol>
    <p className="ik-rc-note">Unofficial, built by students. An offer is not a student.</p>
    <a className="ik-rc-go" href="#/companies">See all companies</a>
  </> });

  return out;
}

const SLIDES = slides();

/* A story-style run through the season. Each progress bar's animation is the timer:
   holding the pointer pauses it, and with reduced motion the slides move only by tap or arrow. */
export default function Recap({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const down = useRef(0);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  const last = SLIDES.length - 1;
  const move = (by: number) => setAt((n) => Math.min(last, Math.max(0, n + by)));
  const slide = SLIDES[at];
  return <dialog ref={ref} className={`ik-recap ${slide.tone} ${held ? 'held' : ''}`} aria-label="Season recap" onCancel={(e) => { e.preventDefault(); onClose(); }}
    onKeyDown={(e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>
    <div className="ik-recap-bars">{SLIDES.map((_, i) => <i key={i} className={i < at ? 'done' : i === at ? 'now' : ''}><span onAnimationEnd={() => move(1)} /></i>)}</div>
    <div className="ik-rc-top">
      <span>VJTI ’27 recap{data.sample && ', made-up data'}</span>
      <button type="button" onClick={onClose} aria-label="Close">✕</button>
    </div>
    <div className="ik-recap-body" key={at} aria-live="polite"
      onPointerDown={() => { down.current = performance.now(); setHeld(true); }}
      onPointerCancel={() => setHeld(false)}
      onPointerUp={(e) => {
        setHeld(false);
        if ((e.target as Element).closest('a') || performance.now() - down.current > 300) return;
        const box = ref.current!.getBoundingClientRect();
        move(e.clientX < box.left + box.width / 3 ? -1 : 1);
      }}>
      {slide.body}
    </div>
    <div className="ik-recap-nav">
      <button type="button" onClick={() => move(-1)} disabled={at === 0} aria-label="Previous">←</button>
      {at === last
        ? <button type="button" className="text" onClick={() => setAt(0)}>Play again</button>
        : <span>Tap to continue</span>}
      <button type="button" onClick={() => move(1)} disabled={at === last} aria-label="Next">→</button>
    </div>
  </dialog>;
}
