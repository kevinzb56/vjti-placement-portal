import type { ReactNode } from 'react';

// Set this once a maintainer address exists. Until then the footer says so instead of inventing one.
export const CONTACT_EMAIL = '';

export type FooterTopic = 'about' | 'privacy' | 'correction' | 'contribute' | 'contact';

export const FOOTER_TITLES: Record<FooterTopic, string> = {
  about: 'About this project',
  privacy: 'Privacy',
  correction: 'Report a correction',
  contribute: 'Add missing data',
  contact: 'Contact',
};

function Reach({ subject }: { subject: string }) {
  return CONTACT_EMAIL
    ? <p><a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`}>Email {CONTACT_EMAIL}</a></p>
    : <p>A contact address has not been set up yet, so nothing can be sent from this page.</p>;
}

export function FooterTopicBody({ topic }: { topic: FooterTopic }) {
  const body: Record<FooterTopic, ReactNode> = {
    about: <>
      <p>A student project that puts companies, pay, eligibility and dates for every branch in one place.</p>
      <p>It is not run by, or affiliated with, VJTI or its placement office. Check official notices before you act.</p>
      <p>Everything shown today is fictional demo data. When real figures arrive, an offer will not be counted as a placed student.</p>
    </>,
    privacy: <>
      <p>This site shows no student names, registration numbers, email addresses or gender.</p>
      <p>The eligibility checker works inside your browser tab. What you type is not sent anywhere.</p>
      <p>One setting, Lite mode, is saved on your device. The site's code sets no cookies and runs no analytics.</p>
    </>,
    correction: <>
      <p>Tell us the company, what looks wrong, and where the right figure comes from.</p>
      <Reach subject="Correction" />
    </>,
    contribute: <>
      <p>Useful additions are pay, CGPA cutoffs, deadlines, roles and selection rounds, with the notice they came from.</p>
      <p>Remove student names and other personal details before sharing a notice.</p>
      <Reach subject="Missing data" />
    </>,
    contact: <Reach subject="Placement portal" />,
  };
  return <div className="p-foot-topic">{body[topic]}</div>;
}

const EXPLORE = [
  ['Companies', '#explorer'],
  ['Upcoming drives', '#upcoming'],
  ['Internships and PPOs', '#internships'],
  ['Season insights', '#analytics'],
  ['Eligibility', '#eligibility'],
  ['Data desk', '#data-desk'],
];

export default function SiteFooter({ onOpen }: { onOpen: (topic: FooterTopic) => void }) {
  const topic = (id: FooterTopic) => (
    <li key={id}><button type="button" onClick={() => onOpen(id)}>{FOOTER_TITLES[id]}</button></li>
  );
  return <div className="ttl-wrap p-foot">
    <div className="p-foot-main">
      <div className="p-foot-notice" data-ttl-rise>
        <h2>Unofficial.<br />Built by students.</h2>
        <p>Not affiliated with VJTI or its placement office. Check official notices before you apply.</p>
      </div>
      <nav className="p-foot-nav" aria-label="Explore" data-ttl-rise>
        <h3>Explore</h3>
        <ul>{EXPLORE.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
      </nav>
      <nav className="p-foot-nav" aria-label="About the data" data-ttl-rise>
        <h3>About the data</h3>
        <ul>{(['correction', 'contribute', 'about', 'privacy', 'contact'] as const).map(topic)}</ul>
      </nav>
    </div>
    <div className="p-foot-base">
      <p>Fictional demo data, dated 6 December 2026.</p>
      <a href="#top">Back to top</a>
    </div>
  </div>;
}
