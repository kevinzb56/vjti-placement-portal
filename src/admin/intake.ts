type Scrubber = (text: string) => { clean: string; removed: number };

const modules = import.meta.glob<{ scrub: Scrubber }>('../shared/scrub.ts', { eager: true });
const realScrubber = Object.values(modules)[0]?.scrub;

export const demoIntake = !realScrubber && import.meta.env.DEV;
export const intakeEnabled = Boolean(realScrubber || demoIntake);

export function scrubField(text: string) {
  if (!intakeEnabled) throw new Error('Notice intake is waiting for the shared scrubber.');
  return (realScrubber?.(text).clean ?? text).trim();
}

export async function noticeHash(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}
