import { useState } from 'react';

// Logo files are real-company data: gitignored, and loaded by address from the dev server only.
// They are never imported, so a build cannot pick them up.
export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A company's logo, or its first letter when there is no file. */
export default function Logo({ name }: { name: string }) {
  const [failed, setFailed] = useState('');
  const img = import.meta.env.DEV && failed !== name;
  return <span className={img ? 'ik-logo-tile img' : 'ik-logo-tile'} data-logo={slug(name)} aria-hidden="true">
    {img ? <img src={`/src/data/logos.local/${slug(name)}.png`} alt="" loading="lazy" onError={() => setFailed(name)} /> : name[0]}
  </span>;
}
