/* Public data endpoint (task A3). Returns totals only: the raw tables stay private.

   Closed by default. Until the placement cell approves publishing, only a signed-in maintainer
   gets data. To open it, set the function secret PUBLISH_DATA to "yes".

   Deploy with "Verify JWT" turned off: visitors send no login, and this file does its own check. */
import { aggregate, type DriveRow } from './aggregate.ts';

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (req: Request) => Promise<Response>): void };

const SEASON = '2026-27';
const PAGE = 1000;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};
const reply = (status: number, body: unknown, cache = 'no-store') =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': cache } });

const url = () => Deno.env.get('SUPABASE_URL')!;

// The server's own key: the new secret key if the project has one, otherwise the older one.
function adminHeaders(): Record<string, string> {
  const secret = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
  if (secret) return { apikey: secret };
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  return { apikey: legacy, Authorization: `Bearer ${legacy}` };
}

async function isMaintainer(req: Request) {
  const auth = req.headers.get('Authorization') ?? '', apikey = req.headers.get('apikey') ?? '';
  if (!auth.startsWith('Bearer ') || !apikey) return false;
  const res = await fetch(`${url()}/auth/v1/user`, { headers: { Authorization: auth, apikey } });
  return res.ok && (await res.json()).app_metadata?.placement_maintainer === true;
}

async function loadDrives() {
  const all: DriveRow[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const query = `select=*,companies(name),drive_branches(branch,offers)&season=eq.${SEASON}&order=id&limit=${PAGE}&offset=${offset}`;
    const res = await fetch(`${url()}/rest/v1/drives?${query}`, { headers: adminHeaders() });
    if (!res.ok) throw new Error(`Reading drives failed with ${res.status}`);
    const page: DriveRow[] = await res.json();
    all.push(...page);
    if (page.length < PAGE) return all;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'GET') return reply(405, { error: 'Only GET is supported.' });
  try {
    const open = Deno.env.get('PUBLISH_DATA') === 'yes';
    if (!open && !await isMaintainer(req)) return reply(403, { error: 'Not published yet.' });
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    return reply(200, aggregate(await loadDrives(), today), open ? 'public, max-age=300' : 'no-store');
  } catch (error) {
    console.error(error);
    return reply(500, { error: 'Could not build the figures.' });
  }
});
