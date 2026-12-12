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
await db.exec(await readFile(new URL('../migrations/20261211000200_submit_placement_correction.sql', import.meta.url), 'utf8'));
const reports = () => db.query("select parsed, scrubbed_text from public.pending_notices where parsed->>'kind' = 'placement_correction'");
const submit = (company, field, reason, value) => db.query(
  'select public.submit_placement_correction($1, $2, $3, $4)', [company, field, reason, value],
);
await db.exec('set role anon');
await assert.rejects(() => db.query('select * from public.pending_notices'), /permission denied/);
await assert.rejects(() => db.query("update public.drives set ctc_lpa = 1"), /permission denied/);
await assert.rejects(() => submit('Sample Company 01', 'offers', 'wrong', 1), /Choose the pay field/);
await assert.rejects(() => submit('Sample Company 01', 'ctc_lpa', 'missing', null), /Enter the missing amount/);
await assert.rejects(() => submit('Sample Company 01', 'ctc_lpa', 'wrong', 'NaN'), /Enter a valid amount/);
await assert.rejects(() => submit('Sample Company 01', 'stipend_pm', 'missing', '15.001'), /two decimal places/);
await submit(' sample company 01 ', 'ctc_lpa', 'wrong', 10);
await submit('Sample Company 01', 'ctc_lpa', 'wrong', '10.0');
await submit('Sample Company 02', 'stipend_pm', 'wrong', null);
await submit('Unmatched Input', 'ctc_lpa', 'wrong', 10);
await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({
  sub: '40000000-0000-4000-8000-000000000001',
  app_metadata: { placement_maintainer: true },
})]);
const first = (await reports()).rows;
assert.equal(first.length, 2);
assert.equal(first[0].parsed.company, 'Sample Company 01');
assert.equal(first[0].parsed.suggested_value, 10);
assert.equal(first[1].parsed.suggested_value, null);
assert.equal((await db.query("select ctc_lpa::int from public.drives where type = 'fte'")).rows[0].ctc_lpa, 12);
await db.query("update public.pending_notices set status = 'approved' where parsed->>'company' = 'Sample Company 01'");
await db.exec('reset role; set role anon');
await submit('Sample Company 01', 'ctc_lpa', 'wrong', 10);
for (let i = 20; i < 33; i++) await submit('Sample Company 01', 'ctc_lpa', 'wrong', i);
await db.exec('reset role');
assert.equal((await reports()).rows.filter(row => row.parsed.company === 'Sample Company 01').length, 12);
await db.close();
console.log('PASS: anonymous submission, table isolation, validation, deduplication, rate limit, maintainer visibility, and pay unchanged.');
