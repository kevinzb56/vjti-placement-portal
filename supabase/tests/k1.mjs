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
const tables = ['companies', 'drives', 'drive_branches', 'pending_notices'];
const counts = [2, 3, 4, 1];
const count = async t => Number((await db.query(`select count(*) as n from public.${t}`)).rows[0].n);
for (const [i,t] of tables.entries()) assert.equal(await count(t), counts[i]);
async function claims(value) { await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(value)]); }
await db.exec('set role anon');
for (const t of tables) await assert.rejects(() => count(t), /permission denied/);
await db.exec('reset role; set role authenticated');
for (const metadata of [{}, {user_metadata:{placement_maintainer:true}}, {app_metadata:{placement_maintainer:'true'}}]) {
  await claims({sub:'40000000-0000-4000-8000-000000000001', ...metadata});
  for (const t of tables) {
    assert.equal(await count(t), 0);
    assert.equal((await db.query(`delete from public.${t} returning *`)).rows.length, 0);
  }
  await assert.rejects(() => db.exec("insert into public.companies(name) values ('Unauthorized')"), /row-level security/);
}
await claims({app_metadata:{placement_maintainer:true}});
assert.equal(await count('companies'), 0);
await claims({sub:'40000000-0000-4000-8000-000000000001', app_metadata:{placement_maintainer:true}});
for (const [i,t] of tables.entries()) {
  assert.equal(await count(t), counts[i]);
  const column = t === 'drive_branches' ? 'offers' : 'id';
  assert.equal((await db.query(`update public.${t} set ${column} = ${column} returning *`)).rows.length, counts[i]);
}
await db.exec("insert into public.companies(name) values ('Maintainer test'); delete from public.companies where name = 'Maintainer test'");
await assert.rejects(() => db.exec("insert into public.companies(name) values ('sample company 01')"), /unique constraint/);
await assert.rejects(() => db.exec("update public.drives set ctc_lpa = -1"), /check constraint/);
await assert.rejects(() => db.exec("update public.drives set cgpa_cutoff = 11"), /check constraint/);
await assert.rejects(() => db.exec("update public.drive_branches set branch = 'INVALID'"), /check constraint/);
await assert.rejects(() => db.exec("update public.drive_branches set offers = -1"), /check constraint/);
await assert.rejects(() => db.exec("update public.pending_notices set status = 'published'"), /check constraint/);
await assert.rejects(() => db.exec("update public.pending_notices set parsed = '[]'::jsonb"), /check constraint/);
await assert.rejects(() => db.exec("delete from public.companies"), /foreign key constraint/);
assert.equal((await db.query('select ctc_lpa from public.drives where type = \'internship\'')).rows[0].ctc_lpa, null);
await db.exec('reset role; set role service_role');
for (const [i,t] of tables.entries()) assert.equal(await count(t), counts[i]);
await db.close();
console.log('PASS: fresh migration; repeatable seed; anonymous denial; ordinary-user and spoofed-metadata denial; maintainer access; constraints; service-role access. Supabase Auth functions are simulated.');
