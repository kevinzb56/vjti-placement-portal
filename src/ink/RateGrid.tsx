import { useEffect, useRef } from 'react';
import { extra } from './extra';

// One card per branch, one dot per student. The lit dots are the placed ones.
export default function RateGrid() {
  const list = useRef<HTMLUListElement>(null);

  // Each card lights up once, when it is first scrolled to.
  useEffect(() => {
    const watch = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('lit');
      watch.unobserve(e.target);
    }), { threshold: 0.35 });
    list.current!.querySelectorAll('li').forEach((li) => watch.observe(li));
    return () => watch.disconnect();
  }, []);

  return <ul className="ik-grids" ref={list}>
    {extra.rates.map((r) => <li key={r.name}>
      <div className="ik-dotgrid" aria-hidden="true">
        {Array.from({ length: r.strength }, (_, i) => <i key={i} className={i < r.placed ? 'on' : undefined} style={{ animationDelay: `${i * 14}ms` }} />)}
      </div>
      <h3>{r.name}<b>{Math.round(r.placed / r.strength * 100)}%</b></h3>
      <p>{r.placed} of {r.strength} placed{r.interns !== null && `, ${r.interns} with a winter internship`}</p>
    </li>)}
  </ul>;
}
