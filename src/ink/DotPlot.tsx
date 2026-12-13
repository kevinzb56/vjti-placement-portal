import { useState } from 'react';
import { data, lpa, rupees } from './data';
import { companyHref } from './ui';

const W = 1000, STEP = 13, PAD = 14;

/* One dot per company on a pay line. Companies with close figures stack upwards. */
export default function DotPlot() {
  const [view, setView] = useState<'ctc' | 'stipend'>('ctc');
  const [on, setOn] = useState<string | null>(null);
  const show = (v: number) => view === 'ctc' ? `${lpa(v)} LPA` : `${rupees(v)} a month`;
  const list = data.companies.filter((c) => c[view] !== null).sort((a, b) => a[view]! - b[view]!);
  if (!list.length) return null;
  const max = list[list.length - 1][view]!;
  const stacks: number[] = [];
  const dots = list.map((c) => {
    const bin = Math.round(c[view]! / max * ((W - PAD * 2) / STEP));
    const level = stacks[bin] = (stacks[bin] ?? -1) + 1;
    return { c, x: PAD + bin * STEP, level };
  });
  const H = Math.max(...stacks.filter((n) => n !== undefined)) * STEP + 46;
  const active = list.find((c) => c.name === on);
  return <div className="ik-chart">
    <div className="ik-toggle" role="group" aria-label="Pay type">
      <button type="button" aria-pressed={view === 'ctc'} onClick={() => { setView('ctc'); setOn(null); }}>Packages</button>
      <button type="button" aria-pressed={view === 'stipend'} onClick={() => { setView('stipend'); setOn(null); }}>Stipends</button>
    </div>
    <p className="ik-readout" aria-live="polite">{active ? <><b>{show(active[view]!)}</b> {active.name}</> : <><b>{list.length}</b> companies with a figure. Point at a dot.</>}</p>
    <svg className="ik-dots" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Companies by ${view === 'ctc' ? 'package' : 'stipend'}`}>
      <line className="ik-grid" x1="0" x2={W} y1={H - 20} y2={H - 20} />
      {dots.map(({ c, x, level }) => <a key={c.name} href={companyHref(c.name)} aria-label={`${c.name}, ${show(c[view]!)}`} onMouseEnter={() => setOn(c.name)} onFocus={() => setOn(c.name)}>
        <circle className={on === c.name ? 'on' : ''} style={{ cx: x, cy: H - 28 - level * STEP }} r="5.5" />
      </a>)}
      {[0, 0.25, 0.5, 0.75, 1].map((f) => <text key={f} x={PAD + f * (W - PAD * 2)} y={H - 4} textAnchor={f === 0 ? 'start' : f === 1 ? 'end' : 'middle'}>{view === 'ctc' ? lpa(Math.round(max * f)) : rupees(Math.round(max * f / 1000) * 1000)}</text>)}
    </svg>
  </div>;
}
