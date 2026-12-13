import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Footer from './Footer';
import Palette from './Palette';
import Waves from './Waves';
import { AboutPage, BranchesPage, CompaniesPage, CompanyPage, Home, OffersPage, PayPage } from './pages';
import { ComparePage, EligibilityPage, GapsPage, InternsPage } from './more';
import { format, transition } from './ui';
import { data } from './data';

gsap.registerPlugin(ScrollTrigger);

const GLASS = '.ik-nav';

const PAGES = [['companies', 'Companies'], ['pay', 'Pay'], ['branches', 'Branches'], ['eligibility', 'Eligibility'], ['interns', '2028'], ['offers', 'Offers'], ['about', 'About']] as const;

// Pages live after the '#', so any static host can serve them without setup.
const readPath = () => window.location.hash.replace(/^#\/?/, '');

function Page({ name, id }: { name: string; id?: string }) {
  if (name === 'companies') return id ? <CompanyPage id={id} /> : <CompaniesPage />;
  if (name === 'pay') return <PayPage />;
  if (name === 'branches') return <BranchesPage />;
  if (name === 'offers') return <OffersPage />;
  if (name === 'about') return <AboutPage />;
  if (name === 'eligibility') return <EligibilityPage />;
  if (name === 'interns') return <InternsPage />;
  if (name === 'compare') return <ComparePage />;
  if (name === 'gaps') return <GapsPage />;
  return <Home />;
}

export default function InkSite() {
  const root = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState(readPath);
  const [name, id] = path.split('/');
  useEffect(() => {
    let current = readPath();
    const change = () => {
      const next = readPath();
      // The logo and name of the company being opened or left travel between list and page.
      const id = [next, current].map((p) => (p.startsWith('companies/') ? p.split('/')[1] : '')).find(Boolean);
      current = next;
      transition(
        () => { setPath(next); setSearching(false); window.scrollTo({ top: 0, behavior: 'instant' }); },
        () => id ? [[document.querySelector(`[data-logo="${id}"]`), 'company-logo'], [document.querySelector(`[data-name="${id}"]`), 'company-name']] : [],
      );
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    const page = PAGES.find(([p]) => p === name)?.[1];
    document.title = page ? `${page} · VJTI ’27` : 'VJTI ’27 placements';
  }, [path]);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const has = (selector: string) => !!root.current?.querySelector(selector);
      gsap.to('.ik-progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });
      if (has('.ik-hero')) {
      gsap.from('.ik-hero .ik-w > span', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.07 });
      gsap.from('.ik-hero-sub > *', { y: 30, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: 0.45 });
      }

      gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
        const end = Number(el.dataset.count), decimals = Number(el.dataset.decimals), o = { v: 0 };
        el.textContent = format(0, decimals);
        gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = format(o.v, decimals); }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      });
      if (has('.ik-stats')) gsap.from('.ik-stat', { y: 18, autoAlpha: 0, duration: 0.55, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: '.ik-stats', start: 'top 82%', once: true } });

      gsap.utils.toArray<HTMLElement>('[data-grow]').forEach((el) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 75%', once: true } });
        const cols = el.querySelectorAll('.ik-col-plot');
        const tracks = el.querySelectorAll('.ik-track');
        const segs = el.querySelectorAll('.ik-ring svg');
        if (cols.length) tl.from(cols, { scaleY: 0, transformOrigin: 'bottom', duration: 1.1, ease: 'expo.out', stagger: 0.08 });
        if (tracks.length) tl.from(tracks, { scaleX: 0, transformOrigin: 'left', duration: 1.1, ease: 'expo.out', stagger: 0.06 });
        if (segs.length) tl.from(segs, { rotate: -220, scale: 0.6, autoAlpha: 0, duration: 1.3, ease: 'expo.out', transformOrigin: 'center' });
      });

      if (has('.ik-time')) {
      const time = { trigger: '.ik-time', start: 'top 70%', end: 'center 45%', scrub: 0.5 };
      gsap.fromTo('.ik-line', { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: time });
      gsap.from('.ik-area', { autoAlpha: 0, ease: 'none', scrollTrigger: time });
      gsap.from('.ik-dot', { scale: 0, transformOrigin: 'center', stagger: 0.2, ease: 'back.out(2)', scrollTrigger: time });
      }

      gsap.utils.toArray<HTMLElement>('.ik-top li').forEach((li) => {
        const t = { trigger: li, start: 'top 92%', once: true };
        gsap.from(li.querySelector('.ik-top-fill'), { scaleX: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: t });
        gsap.from(li.querySelector('.ik-top-row'), { x: -40, autoAlpha: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: t });
      });
    });
    return () => mm.revert();
  }, [path]);

  const [searching, setSearching] = useState(false);

  // Phones keep the bar to one row and put the pages behind a menu button.
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const out = (e: PointerEvent) => { if (!(e.target as Element).closest('.ik-nav')) setMenu(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false); };
    window.addEventListener('pointerdown', out);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointerdown', out); window.removeEventListener('keydown', esc); };
  }, [menu]);
  useEffect(() => setMenu(false), [path]);

  // One highlight that slides to whichever page is open.
  const links = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const on = links.current?.querySelector<HTMLElement>('[aria-current]');
      const p = pill.current!;
      p.style.opacity = on ? '1' : '0';
      if (!on) return;
      p.style.width = `${on.offsetWidth}px`;
      p.style.transform = `translateX(${on.offsetLeft}px)`;
      const bar = links.current!;
      if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
    };
    place();
    document.fonts?.ready.then(place);
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [name]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching(true); } };
    const shine = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>(GLASS);
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('pointermove', shine, { passive: true });
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointermove', shine); };
  }, []);

  return <div className="ik" ref={root}>
    <div className="ik-progress" aria-hidden="true" />
    <div className="ik-patches" aria-hidden="true"><Waves /></div>
    <nav className="ik-nav" aria-label="Primary">
      <a href="#/" className="ik-logo" onClick={() => setMenu(false)}>
        <span className="ik-mark" aria-hidden="true"><i /><i /><i /><i /></span>
        VJTI ’27 <small>placements</small>
      </a>
      <div ref={links} id="ik-links" className={menu ? 'open' : undefined} onClick={(e) => { if ((e.target as Element).closest('a')) setMenu(false); }}>
        <i className="ik-pill" ref={pill} aria-hidden="true" />
        {PAGES.map(([p, label]) => <a key={p} href={`#/${p}`} aria-current={name === p ? 'page' : undefined}>{label}</a>)}
      </div>
      <button type="button" className="ik-find" onClick={() => setSearching(true)} aria-label="Search companies">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
        <kbd>⌘K</kbd>
      </button>
      <button type="button" className="ik-burger" aria-expanded={menu} aria-controls="ik-links" aria-label="Menu" onClick={() => setMenu((v) => !v)}><i /><i /></button>
    </nav>

    <main key={path}><Page name={name} id={id} /></main>

    <Footer />
    {data.sample && <p className="ik-demo">Demo with made-up data</p>}
    {searching && <Palette onClose={() => setSearching(false)} />}
  </div>;
}
