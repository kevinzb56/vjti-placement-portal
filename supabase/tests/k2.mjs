import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
// Install the test-only engine in tmp/k1-check; production has no new dependencies.
import { PGlite } from '../../tmp/k1-check/node_modules/@electric-sql/pglite/dist/index.js';
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
grant usage on schema public, auth to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;`);
await db.exec(await readFile(new URL('../migrations/20261210000100_placement_schema.sql', import.meta.url), 'utf8'));
const seed = await readFile(new URL('../seed.sql', import.meta.url), 'utf8');
await db.exec(seed);
await db.exec(seed);
await db.exec(await readFile(new URL('../migrations/20261211000100_review_placement_notice.sql', import.meta.url), 'utf8'));
const fixture = {
  kind: 'placement_drive', company: 'sample company 01', season: '2026-27', type: 'fte',
  role: 'Fictional K2 engineer', ctc_lpa: 12, deadline: '2027-01-15T12:00:00+05:30',
  source: 'Email', branches: ['CS', 'IT'],
};
async function queue(text, fields) {
  const { rows } = await db.query(
    "insert into public.pending_notices(scrubbed_text, content_hash, parsed) values ($1, encode(sha256(convert_to($1,'UTF8')), 'hex'), $2) returning id",
    [text, JSON.stringify(fields)],
  );
  return rows[0].id;
}
const approved = await queue('Fictional approval', fixture);
const rejected = await queue('Fictional rejection', { ...fixture, company: 'Rejected Demo Company' });
const invalid = await queue('Fictional invalid branch', { ...fixture, company: 'Rollback Demo Company', branches: ['CS', 'INVALID'] });
const seeded = '30000000-0000-4000-8000-000000000001';
const review = (id, approve) => db.query('select public.review_placement_notice($1, $2) as drive', [id, approve]);
const status = async id => (await db.query('select status from public.pending_notices where id=$1', [id])).rows[0].status;
await db.exec('set role anon');
await assert.rejects(() => review(approved, true), /permission denied/);
await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({
  sub: '40000000-0000-4000-8000-000000000001', user_metadata: { placement_maintainer: true },
})]);
await assert.rejects(() => review(approved, true), /unavailable/);
await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({
  sub: '40000000-0000-4000-8000-000000000001', app_metadata: { placement_maintainer: true },
})]);
const { rows: [{ drive }] } = await review(approved, true);
assert.equal(await status(approved), 'approved');
await assert.rejects(() => review(approved, true), /already been reviewed/);
assert.deepEqual((await db.query('select branch,offers from public.drive_branches where drive_id=$1 order by branch', [drive])).rows, [
  {branch:'CS', offers:null}, {branch:'IT', offers:null},
]);
assert.equal((await db.query('select company_id from public.drives where id=$1', [drive])).rows[0].company_id,
  '10000000-0000-4000-8000-000000000001');
assert.equal((await review(rejected, false)).rows[0].drive, null);
assert.equal(await status(rejected), 'rejected');
await assert.rejects(() => review(rejected, true), /already been reviewed/);
await assert.rejects(() => review(invalid, true), /check constraint/);
assert.equal(await status(invalid), 'pending');
await assert.rejects(() => review(seeded, true), /structured drive details/);
assert.equal((await db.query('select count(*)::int as n from public.drives')).rows[0].n, 4);
assert.equal((await db.query('select count(*)::int as n from public.companies')).rows[0].n, 2);
await db.close();
console.log('PASS: authorization, approval, replay prevention, rejection, and transactional rollback.');
