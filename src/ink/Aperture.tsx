import { useEffect, useRef, type ReactNode } from 'react';
import { data, lpa } from './data';
import Silk from './Silk';
import { Words } from './ui';

// The home page opening: the headline parts, and the small window between the halves grows into the season's figures.
export default function Aperture({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const gap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current!, box = stage.current!, hole = gap.current!;
    let frame = 0;
    const update = () => {
      frame = 0;
      const travel = el.offsetHeight - box.offsetHeight;
      // Fully open at three quarters of the way, so the figures stay put for a moment.
      const raw = travel > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / travel / 0.75)) : 1;
      const open = raw * raw * (3 - 2 * raw);
      const b = box.getBoundingClientRect(), h = hole.getBoundingClientRect(), rest = 1 - open;
      const edge = [h.top - b.top, b.right - h.right, b.bottom - h.bottom, h.left - b.left].map((v) => `${(v * rest).toFixed(1)}px`);
      el.style.setProperty('--open', open.toFixed(3));
      el.style.setProperty('--clip', `inset(${edge.join(' ')} round ${(18 * rest).toFixed(1)}px)`);
      el.toggleAttribute('data-shown', open > 0.6);
    };
    const queue = () => { frame ||= requestAnimationFrame(update); };
    update();
    const resized = new ResizeObserver(queue);
    resized.observe(box);
    resized.observe(hole.parentElement!);
    document.fonts?.ready.then(queue);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => { cancelAnimationFrame(frame); resized.disconnect(); window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); };
  }, []);

  const figures = [
    { value: String(data.fte.offers), label: 'placement and PPO offers' },
    ...(data.fte.median === null ? [] : [{ value: lpa(data.fte.median), unit: 'LPA', label: 'median package' }]),
    ...(data.fte.highest === null ? [] : [{ value: lpa(data.fte.highest), unit: 'LPA', label: 'highest package' }]),
  ];

  return <header className="ik-hero ik-aperture" ref={root}>
    <div className="ik-aperture-stage" ref={stage}>
      <div className="ik-aperture-rest">
        <h1>
          <span className="left"><Words text="Every company," /></span>
          <span className="ik-aperture-gap" ref={gap} aria-hidden="true" />
          <span className="right"><Words text="one list." /></span>
        </h1>
        <div className="ik-hero-sub">{children}</div>
      </div>

      <div className="ik-aperture-window">
        <Silk />
        <h2>The 2027 season so far</h2>
        <dl>{figures.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}{f.unit && <small> {f.unit}</small>}</dd></div>)}</dl>
        <a className="ik-btn" href="#/companies">See all {data.companies.length} companies</a>
      </div>
    </div>
  </header>;
}
