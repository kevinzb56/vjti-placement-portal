import { useEffect, useRef, type PointerEvent } from 'react';
import gsap from 'gsap';
import { data, lpa, updatedLabel } from './data';

// Buttons lean a little towards the cursor, and spring back when it leaves.
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pull = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse' || still()) return;
  const r = e.currentTarget.getBoundingClientRect();
  gsap.to(e.currentTarget, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4, ease: 'power2.out' });
};
const release = (e: PointerEvent<HTMLElement>) => { gsap.to(e.currentTarget, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.35)' }); };
const magnet = { onPointerMove: pull, onPointerLeave: release };

export default function Footer() {
  const wrap = useRef<HTMLElement>(null);

  // --p runs from 0 to 1 as the page lifts off the footer. CSS does the rest.
  useEffect(() => {
    const el = wrap.current!;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--p', Math.min(1, Math.max(0, (window.innerHeight - r.top) / r.height)).toFixed(3));
    };
    const queue = () => { frame ||= requestAnimationFrame(update); };
    update();
    const resized = new ResizeObserver(queue);
    resized.observe(document.body);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => { cancelAnimationFrame(frame); resized.disconnect(); window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); };
  }, []);

  const facts = [
    `${data.fte.offers} placement offers`,
    `${data.internship.offers} internship offers`,
    `${data.companies.length} companies`,
    ...(data.fte.highest === null ? [] : [`Highest ${lpa(data.fte.highest)} LPA`]),
    ...(data.fte.median === null ? [] : [`Median ${lpa(data.fte.median)} LPA`]),
  ];
  const row = [...facts, ...facts].map((f, i) => <span key={i}>{f}<i>✦</i></span>);

  // A link reached by keyboard may still be under the page, so scroll until it shows.
  return <footer className="ik-foot" ref={wrap} onFocus={(e) => { if (e.target.matches(':focus-visible')) window.scrollTo({ top: document.documentElement.scrollHeight }); }}>
    <div className="ik-foot-stage">
      <div className="ik-foot-glow" aria-hidden="true" />
      <div className="ik-foot-word" aria-hidden="true">VJTI ’27</div>
      <div className="ik-foot-tape" aria-hidden="true"><div>{row}{row}</div></div>

      <div className="ik-foot-main">
        <h2>Find your company.</h2>
        <div>
          <a className="ik-btn solid" href="#/companies" {...magnet}>Browse companies</a>
        </div>
      </div>

      <div className="ik-wrap ik-foot-base">
        <p><b>Unofficial. Built by students.</b> Not affiliated with VJTI or its placement office. Check official notices before you act.</p>
        <p>Updated {updatedLabel}. <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: still() ? 'instant' : 'smooth' })}>Back to top</button></p>
      </div>
    </div>
  </footer>;
}
