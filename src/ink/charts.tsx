import { useState } from 'react';
import { data, lpa, rupees, type Band } from './data';
import Logo from './Logo';

/* Pay distribution: one series, so one colour. Bars keep their DOM nodes and
   re-scale when the view changes, which is what makes the switch animate. */
export function PayChart() {
  const [view, setView] = useState<'fte' | 'intern'>('fte');
  const [hover, setHover] = useState<number | null>(null);
  const bands = view === 'fte' ? data.payBands : data.stipendBands;
  const stats = view === 'fte' ? data.fte : data.internship;
  const max = Math.max(...bands.map((b) => b.count), 1);
  const active = hover !== null ? bands[hover] : null;
  return <div className="ik-chart" data-grow>
    <div className="ik-toggle" role="group" aria-label="Pay type">
      <button type="button" aria-pressed={view === 'fte'} onClick={() => setView('fte')}>Placements and PPOs</button>
      <button type="button" aria-pressed={view === 'intern'} onClick={() => setView('intern')}>Internships</button>
    </div>
    <p className="ik-readout" aria-live="polite">
      {active
        ? <><b>{active.count}</b> offers at {active.label}{view === 'fte' ? ' LPA' : ' a month'}, {Math.round(active.count / stats.known * 100)}% of those with a figure</>
        : <><b>{stats.median === null ? 'Not enough data' : view === 'fte' ? `${lpa(stats.median)} LPA` : rupees(stats.median)}</b> is the median {view === 'fte' ? 'package' : 'monthly stipend'}</>}
    </p>
    <div className="ik-hist" onMouseLeave={() => setHover(null)}>
      {Array.from({ length: bands.length }, (_, i) => bands[i]).map((b: Band, i) => (
        <button type="button" key={i} className={`ik-col ${hover === i ? 'on' : ''}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} aria-label={`${b.label}: ${b.count} offers`}>
          <span className="ik-col-plot"><span className="ik-col-fill" style={{ height: `${b.count / max * 100}%` }}><em>{b.count}</em></span></span>
          <small>{b.label}</small>
        </button>
      ))}
    </div>
    <p className="ik-note">Based on {stats.known} of {stats.offers} offers. The other {stats.offers - stats.known} have no figure recorded.</p>
  </div>;
}

const METRICS = [
  { id: 'median', label: 'Median package', get: (b: typeof data.branches[number]) => b.median, show: (v: number) => `${lpa(v)} LPA` },
  { id: 'offers', label: 'Placement offers', get: (b: typeof data.branches[number]) => b.offers, show: (v: number) => `${v}` },
  { id: 'internships', label: 'Internship offers', get: (b: typeof data.branches[number]) => b.internships, show: (v: number) => `${v}` },
] as const;

/* Branch ranking: rows are positioned by rank, so changing the measure slides them into the new order. */
export function BranchChart() {
  const [metric, setMetric] = useState(0);
  const [picked, setPicked] = useState(data.branches[0].name);
  const m = METRICS[metric];
  const order = [...data.branches].sort((a, b) => (m.get(b) ?? -1) - (m.get(a) ?? -1)).map((b) => b.name);
  const max = Math.max(...data.branches.map((b) => m.get(b) ?? 0), 1);
  const branch = data.branches.find((b) => b.name === picked)!;
  return <div className="ik-branches">
    <div className="ik-chart" data-grow>
      <div className="ik-toggle" role="group" aria-label="Rank branches by">
        {METRICS.map((x, i) => <button type="button" key={x.id} aria-pressed={i === metric} onClick={() => setMetric(i)}>{x.label}</button>)}
      </div>
      <div className="ik-rank" style={{ '--n': data.branches.length } as React.CSSProperties}>
        {data.branches.map((b) => {
          const v = m.get(b);
          return <button type="button" key={b.name} className="ik-rank-row" aria-pressed={picked === b.name} style={{ '--i': order.indexOf(b.name) } as React.CSSProperties} onClick={() => setPicked(b.name)}>
            <span>{b.name}</span>
            <span className="ik-track"><span className="ik-fill" style={{ transform: `scaleX(${(v ?? 0) / max})` }} /></span>
            <span className="ik-num">{v === null ? 'Too few' : m.show(v)}</span>
          </button>;
        })}
      </div>
    </div>
    <aside className="ik-branch-card" key={branch.name} aria-live="polite">
      <h3>{branch.name}</h3>
      <dl>
        <div><dt>Placement offers</dt><dd>{branch.offers}</dd></div>
        <div><dt>Median package</dt><dd>{branch.median === null ? 'Too few' : `${lpa(branch.median)} LPA`}</dd></div>
        <div><dt>Average package</dt><dd>{branch.average === null ? 'Too few' : `${lpa(branch.average)} LPA`}</dd></div>
        <div><dt>Internship offers</dt><dd>{branch.internships ?? 'Too few'}</dd></div>
      </dl>
      <h4>Hired the most</h4>
      {branch.recruiters.length
        ? <ul>{branch.recruiters.map((r) => <li key={r.name}><Logo name={r.name} /><span>{r.name}</span><b>{r.offers}</b></li>)}</ul>
        : <p className="ik-note">No company made {data.k} or more offers here.</p>}
      <p className="ik-note">Package figures use the {branch.known} offers that list one.</p>
    </aside>
  </div>;
}

/* Offers over time: the line draws itself when scrolled into view. */
export function Timeline() {
  const pts = data.timeline.points;
  const [hover, setHover] = useState(pts.length - 1);
  const W = 1000, H = 320, pad = 40;
  const max = Math.max(...pts.map((p) => p.count), 1);
  const x = (i: number) => pts.length === 1 ? W / 2 : pad + i * (W - pad * 2) / (pts.length - 1);
  const y = (v: number) => H - 20 - v / max * (H - 70);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.count)}`).join(' ');
  const h = pts[Math.min(hover, pts.length - 1)];
  if (!h) return null;
  return <div className="ik-chart ik-time">
    <p className="ik-readout" aria-live="polite"><b>{h.count} offers</b> {h.label}</p>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Offers over time. ${pts.map((p) => `${p.label}: ${p.count}`).join(', ')}`}>
      {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} className="ik-grid" x1="0" x2={W} y1={y(max * f)} y2={y(max * f)} />)}
      <path className="ik-area" d={`${line} L${x(pts.length - 1)},${H - 20} L${x(0)},${H - 20} Z`} />
      <path className="ik-line" d={line} pathLength={1} />
      <line className="ik-cross" x1={x(hover)} x2={x(hover)} y1="10" y2={H - 20} />
      {pts.map((p, i) => <g key={p.label}>
        <circle className={`ik-dot ${i === hover ? 'on' : ''}`} cx={x(i)} cy={y(p.count)} r={i === hover ? 9 : 6} />
        <rect x={x(i) - (W / pts.length) / 2} y="0" width={W / pts.length} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
      </g>)}
    </svg>
    <div className="ik-months">{pts.map((p, i) => <button type="button" key={p.label} aria-pressed={i === hover} onClick={() => setHover(i)} onFocus={() => setHover(i)}><span>{p.label}</span><b>{p.count}</b></button>)}</div>
    <p className="ik-note">{data.timeline.undated} offers have no date in the records and are not drawn.</p>
  </div>;
}

/* How offers arrived, as a ring. Shade carries the order and every slice is labelled beside it. */
export function Routes() {
  const total = data.routes.reduce((s, r) => s + r.count, 0);
  const [on, setOn] = useState(0);
  let start = 0;
  return <div className="ik-routes" data-grow>
    <div className="ik-ring">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        {data.routes.map((r, i) => {
          const len = r.count / total * 100;
          const seg = <circle key={r.label} className={`ik-seg s${i} ${on === i ? 'on' : ''}`} cx="100" cy="100" r="78" pathLength={100} strokeDasharray={`${Math.max(len - 0.8, 0)} ${100 - Math.max(len - 0.8, 0)}`} strokeDashoffset={-start} onMouseEnter={() => setOn(i)} />;
          start += len;
          return seg;
        })}
      </svg>
      <div><b>{Math.round(data.routes[on].count / total * 100)}%</b><span>{data.routes[on].label}</span></div>
    </div>
    <ul>{data.routes.map((r, i) => <li key={r.label}><button type="button" aria-pressed={on === i} onClick={() => setOn(i)} onMouseEnter={() => setOn(i)}><i className={`s${i}`} /><span>{r.label}</span><b>{r.count}</b></button></li>)}</ul>
  </div>;
}
