import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { data, lpa, rupees, updatedLabel } from './data';
import { BranchChart, PayChart, Routes, Timeline } from './charts';
import Companies from './Companies';

gsap.registerPlugin(ScrollTrigger);

const top = data.companies.filter((c) => c.ctc !== null).sort((a, b) => b.ctc! - a.ctc!).slice(0, 12);
const marquee = data.companies.filter((c) => c.ctc !== null).slice(0, 28).map((c) => c.name);

const STATS: { value: number | null; decimals?: number; prefix?: string; suffix?: string; label: string }[] = [
  { value: data.fte.offers, label: 'Placement and PPO offers' },
  { value: data.internship.offers, label: 'Internship offers' },
  { value: data.fte.median, decimals: 2, suffix: ' LPA', label: `Median package, from ${data.fte.known} offers` },
  { value: data.fte.average, decimals: 2, suffix: ' LPA', label: 'Average package' },
  { value: data.fte.highest, decimals: 1, suffix: ' LPA', label: 'Highest package' },
  { value: data.internship.median, prefix: '₹', label: `Median monthly stipend, from ${data.internship.known} offers` },
];

const format = (v: number, decimals = 0) => decimals ? String(+v.toFixed(decimals)) : Math.round(v).toLocaleString('en-IN');

function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((w, i) => <span className="ik-w" key={i}><span>{w}</span>{' '}</span>)}</>;
}

function Strip({ names, reverse }: { names: string[]; reverse?: boolean }) {
  return <div className={`ik-strip ${reverse ? 'rev' : ''}`}><div>{[...names, ...names].map((n, i) => <span key={i}>{n}</span>)}</div></div>;
}

export default function InkSite() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.ik-hero .ik-w > span', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.07 });
      gsap.from('.ik-hero-sub > *', { y: 30, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: 0.45 });
      gsap.to('.ik-hero h1', { yPercent: -14, scale: 0.92, autoAlpha: 0.15, transformOrigin: 'left top', ease: 'none', scrollTrigger: { trigger: '.ik-hero', start: 'top top', end: 'bottom top', scrub: 0.4 } });
      gsap.fromTo('.ik-strip:not(.rev) > div', { x: 0 }, { x: -260, ease: 'none', scrollTrigger: { trigger: '.ik-strips', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      gsap.fromTo('.ik-strip.rev > div', { x: -260 }, { x: 0, ease: 'none', scrollTrigger: { trigger: '.ik-strips', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      gsap.to('.ik-progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });

      gsap.utils.toArray<HTMLElement>('.ik-h2').forEach((h) => {
        gsap.from(h.querySelectorAll('.ik-w > span'), { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
      });
      gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
        const end = Number(el.dataset.count), decimals = Number(el.dataset.decimals), o = { v: 0 };
        el.textContent = format(0, decimals);
        gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = format(o.v, decimals); }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      });
      gsap.from('.ik-stat', { y: 60, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: '.ik-stats', start: 'top 82%', once: true } });

      gsap.utils.toArray<HTMLElement>('[data-grow]').forEach((el) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 75%', once: true } });
        const cols = el.querySelectorAll('.ik-col-plot');
        const tracks = el.querySelectorAll('.ik-track');
        const segs = el.querySelectorAll('.ik-ring svg');
        if (cols.length) tl.from(cols, { scaleY: 0, transformOrigin: 'bottom', duration: 1.1, ease: 'expo.out', stagger: 0.08 });
        if (tracks.length) tl.from(tracks, { scaleX: 0, transformOrigin: 'left', duration: 1.1, ease: 'expo.out', stagger: 0.06 });
        if (segs.length) tl.from(segs, { rotate: -220, scale: 0.6, autoAlpha: 0, duration: 1.3, ease: 'expo.out', transformOrigin: 'center' });
      });

      const time = { trigger: '.ik-time', start: 'top 70%', end: 'center 45%', scrub: 0.5 };
      gsap.fromTo('.ik-line', { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: time });
      gsap.from('.ik-area', { autoAlpha: 0, ease: 'none', scrollTrigger: time });
      gsap.from('.ik-dot', { scale: 0, transformOrigin: 'center', stagger: 0.2, ease: 'back.out(2)', scrollTrigger: time });

      gsap.utils.toArray<HTMLElement>('.ik-top li').forEach((li) => {
        const t = { trigger: li, start: 'top 92%', once: true };
        gsap.from(li.querySelector('.ik-top-fill'), { scaleX: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: t });
        gsap.from(li.querySelector('.ik-top-row'), { x: -40, autoAlpha: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: t });
      });
    });
    return () => mm.revert();
  }, []);

  const search = () => {
    document.getElementById('companies')?.scrollIntoView();
    setTimeout(() => document.getElementById('ik-search')?.focus({ preventScroll: true }), 400);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  return <div className="ik" ref={root}>
    <div className="ik-progress" aria-hidden="true" />
    <nav className="ik-nav" aria-label="Primary">
      <a href="#top" className="ik-logo">VJTI ’27</a>
      <div><a href="#pay">Pay</a><a href="#branches">Branches</a><a href="#timeline">Timeline</a><a href="#companies">Companies</a><a href="#about">About</a></div>
      <button type="button" onClick={search}>Search</button>
    </nav>

    <main id="top">
      <header className="ik-hero ik-wrap">
        <h1>
          <span><Words text={`${data.companies.length} companies.`} /></span>
          <span className="dim"><Words text={`${data.fte.offers} offers.`} /></span>
          {data.fte.median !== null && <span className="hit"><Words text={`${lpa(data.fte.median)} LPA median.`} /></span>}
        </h1>
        <div className="ik-hero-sub">
          <p>Who came to VJTI, what they offered and how each of the nine branches did in the 2027 season.</p>
          <div><a className="ik-btn solid" href="#companies">Browse companies</a><a className="ik-btn" href="#pay">See the pay spread</a></div>
          {data.sample && <p className="ik-note">Showing made-up sample data.</p>}
        </div>
      </header>

      <div className="ik-strips" aria-hidden="true"><Strip names={marquee.slice(0, 14)} /><Strip names={marquee.slice(14)} reverse /></div>

      <section className="ik-wrap ik-section" aria-labelledby="h-season">
        <h2 className="ik-h2" id="h-season"><Words text="The season in numbers" /></h2>
        <div className="ik-stats">{STATS.map((s) => <div className="ik-stat" key={s.label}>
          <b>{s.value === null ? 'Too few' : <>{s.prefix}<span data-count={s.value} data-decimals={s.decimals ?? 0}>{format(s.value, s.decimals)}</span><small>{s.suffix}</small></>}</b>
          <span>{s.label}</span>
        </div>)}</div>
        <p className="ik-note">An offer is not a student: one person can hold more than one.</p>
      </section>

      <section className="ik-wrap ik-section" id="pay" aria-labelledby="h-pay">
        <h2 className="ik-h2" id="h-pay"><Words text="Where the pay lands" /></h2>
        <PayChart />
      </section>

      <section className="ik-wrap ik-section" id="branches" aria-labelledby="h-branch">
        <h2 className="ik-h2" id="h-branch"><Words text="Branch by branch" /></h2>
        <BranchChart />
      </section>

      <section className="ik-wrap ik-section" id="timeline" aria-labelledby="h-time">
        <h2 className="ik-h2" id="h-time"><Words text="When the offers came" /></h2>
        <Timeline />
      </section>

      <section className="ik-wrap ik-section" aria-labelledby="h-route">
        <h2 className="ik-h2" id="h-route"><Words text="How they came" /></h2>
        <Routes />
      </section>

      <section className="ik-wrap ik-section" aria-labelledby="h-top">
        <h2 className="ik-h2" id="h-top"><Words text="Top packages" /></h2>
        <ol className="ik-top">{top.map((c) => <li key={c.name}>
          <span className="ik-top-fill" style={{ width: `${c.ctc! / top[0].ctc! * 100}%` }} />
          <span className="ik-top-row"><b>{c.name}</b><span className="ik-num">{lpa(c.ctc!)} LPA</span></span>
        </li>)}</ol>
      </section>

      <section className="ik-wrap ik-section" id="companies" aria-labelledby="h-co">
        <h2 className="ik-h2" id="h-co"><Words text="Every company" /></h2>
        <Companies />
      </section>

      <section className="ik-wrap ik-section ik-about" id="about" aria-labelledby="h-about">
        <h2 className="ik-h2" id="h-about"><Words text="How this is counted" /></h2>
        <div>
          <article><h3>Sources</h3><p>The batch offers sheet, Superset listings seen by one branch, and companies that wrote by email. A listing on Superset does not mean anyone was hired.</p></article>
          <article><h3>Figures</h3><p>Median and average use only offers with a recorded figure. A median stipend of {data.internship.median === null ? 'this kind' : rupees(data.internship.median)} means half the recorded stipends are at or above it.</p></article>
          <article><h3>Privacy</h3><p>No student names, numbers, emails or gender. Any group smaller than {data.k} is not counted out.</p></article>
        </div>
      </section>
    </main>

    <footer className="ik-foot">
      <div className="ik-wrap">
        <div>
          <p className="ik-foot-lead">Unofficial. Built by students.</p>
          <p>Not affiliated with VJTI or its placement office. Check official notices before you act.</p>
        </div>
        <p>Updated {updatedLabel}. <a href="#top">Back to top</a></p>
      </div>
    </footer>
  </div>;
}
