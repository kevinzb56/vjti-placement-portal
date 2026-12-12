# K1 database

Apply `migrations/20261210000100_placement_schema.sql` through Supabase migrations or the SQL editor on a fresh development project. Run `seed.sql` only for fictional development data. The seed is repeatable and does not overwrite existing rows. No hosted project has been configured by this change.

## Maintainer access

Create/invite maintainer accounts through Supabase Auth. From a trusted administrator environment, merge `placement_maintainer: true` (a JSON boolean) into that user's `app_metadata`. Never use `user_metadata`, and never expose a service-role key in Vite or a browser. Refresh the user's session after assigning the flag. Revocation via metadata takes effect when existing access tokens expire; use short token lifetimes and revoke sessions when removing access.

All four tables have RLS. Anonymous users have no table privileges. Authenticated users need a non-null Auth user ID and the administrator-assigned flag for every read/write. The service role intentionally bypasses RLS for trusted import and aggregate endpoint code. No visitor login gate or public raw-data view is created.

## Contract for Kartik (A2/A3)

- Tables and columns follow files/AGENTS.md. Company names are unique ignoring case; aliases are text arrays.
- Season is a shared academic-year label such as `2026-27`. Unknown values stay NULL; do not convert them to zero.
- `source` is provenance (`Superset`, `Offers sheet`, `Email`), while `ppo` is a drive type. Role and location are nullable text.
- `drive_branches.offers` counts offers, not people. Raw counts are private; A3 must suppress small counts and subtraction-based disclosure before publishing.
- Intake must scrub both text and parsed JSON locally before upload. Hash the UTF-8 scrubbed text with SHA-256, lowercase hex. Hash uniqueness deduplicates notices; semantic drive merging remains A1's responsibility.
- Marking a notice approved does not itself create a drive in K1. K2 must implement transactional approval and rejection.
- K4 needs a controlled server submission path, not anonymous table grants.
- Current schema lacks the historical first-offer dates used by the existing timeline builder. Deadline is not an offer date. Coordinate a later migration if A2/A3 need this field; do not invent timeline dates.

## Verification

From the repository root:

```powershell
npm.cmd install --prefix tmp/k1-check --no-save --package-lock=false @electric-sql/pglite
node supabase/tests/k1.mjs
npm.cmd run typecheck
npm.cmd run build
```

The test runs the actual migration and seed against fresh embedded PostgreSQL (PGlite), with minimal simulated Supabase Auth functions and roles. It checks seed replay, RLS, metadata spoofing, maintainer permissions and constraints. This does not verify hosted Auth or PostgREST. Before marking K1 fully accepted, apply to a fresh Supabase project and verify REST reads of all four tables fail with only the anonymous key, and succeed with an authorized maintainer session.

## K2 maintainer desk

From the repo root, link the development project if needed. Preview and apply
the K2 migration through the Supabase CLI:

```powershell
npx.cmd supabase db push --remote --dry-run
npx.cmd supabase db push --remote
```

The pending migration on an existing K1 project should be
`20261211000100_review_placement_notice.sql`.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the ignored
`.env.local`. Start Vite with `npm.cmd run dev` and open `/admin.html`.
Use a Supabase Auth account with the K1 maintainer flag.

With fictional data, save a new notice, open it in the review queue and
approve it. Verify its company and drive appear in Edit pay. Save a second
notice with different text, reject it and confirm there is no corresponding
drive. The K1 seed notice has no structured drive fields, so it can only be
rejected. Blank pay values remain unknown.

The browser calls the shared `src/shared/scrub.ts` when available. Without it,
the development server permits fictional intake after confirmation, and the
production build disables new intake. Review remains available for notices
already queued. Use test accounts and fictional notices on the development
project.

For a production build that includes both the site and the maintainer page,
use the maintainer-owned config until the shared Vite config is coordinated:

```powershell
npm.cmd run build -- --config src/admin/vite.config.ts
```

Run `node supabase/tests/k2.mjs` after installing the K1 test runtime above.
The test covers authorization, repeated approval, rejection and rollback.

## K4 public correction form

Preview and apply `20261211000200_submit_placement_correction.sql` with
`npx.cmd supabase db push --remote --dry-run` and
`npx.cmd supabase db push --remote`. Use the same project URL and publishable
key as K2. Start Vite and open `/correction.html` without signing in. The
three-page production build uses `npm.cmd run build -- --config src/admin/vite.config.ts`.

Submit a report for an existing fictional company, such as Sample Company 01.
Open the maintainer Review queue and confirm the company, pay field, report
type and suggested amount. Use Edit pay for any verified change, then mark
the report resolved or dismiss it. Submitting or resolving a report does not
change a drive. The public site can link to /correction.html when Kartik wires
the public entry point.

The RPC queues only matched companies, skips duplicate pending reports, and
accepts up to twelve reports per company per hour. Responses confirm receipt
without revealing whether a private database match or queue insert occurred.
The form stores only canonical company details and structured pay fields.
It does not collect contact details, free-text comments or network identifiers.

Run `node supabase/tests/k4.mjs` with the test runtime above. It exercises the
migration against embedded PostgreSQL, including anonymous submission with
unchanged direct table permissions.
