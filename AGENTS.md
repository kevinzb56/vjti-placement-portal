# VJTI placement portal: shared plan for coding agents

Two people build this repo, each with their own agent:

| Person | Agent | Area |
| --- | --- | --- |
| Kartik | Claude Code | Website and data |
| Kevin | Codex | Backend and admin |

Read this whole file before changing anything. If your human asks for something that breaks a rule here, say so first.

## 1. What this is

An unofficial, student-built site showing which companies came to VJTI, what they offered and how each branch did. Reference for quality: https://placed-27.pages.dev/ (match it, do not copy it).

**Today:** a static front end in the "Black ink" design (black, white, orange `#ff5a1f`, Geist) with animated charts and a searchable company list. There is no backend yet.

## 2. Run it

```bash
npm install
npm run dev
```

Before every push, both must pass:

```bash
npm run typecheck
```

```bash
npm run build
```

Stack: Vite 6, React 18, TypeScript, GSAP ScrollTrigger. Backend to be added: Supabase. Do not migrate to Next.js (older planning notes mention it; we are keeping Vite).

## 3. Who owns which files

Edit only your own area. This is what keeps the two agents from overwriting each other.

| Files | Owner |
| --- | --- |
| `src/ink/**` (the live site) | Kartik / Claude |
| `scripts/**`, `src/data/placements.sample.json` | Kartik / Claude |
| `src/shared/**` (new: scrub and merge logic) | Kartik / Claude |
| `supabase/functions/**` (new: public data endpoint) | Kartik / Claude |
| `supabase/migrations/**`, `supabase/seed.sql` (new: database) | Kevin / Codex |
| `src/admin/**`, `admin.html` (new: maintainer pages) | Kevin / Codex |
| `src/ink/data.ts`, `src/main.tsx`, `package.json`, `vite.config.ts`, `index.html`, this file | Shared: tell the other person before editing |

`src/App.tsx`, `src/components/**`, `src/index.css`, `src/data.js` and `src/lib/**` are the old design and are not used. Do not edit or import them.

## 4. The contract between front end and backend

The site reads one object of type `Data`, defined in `src/ink/data.ts`. That type is the contract.

- The backend's job is to produce exactly that shape.
- Statistics rules (medians, pay bands, hiding small counts) are implemented in `scripts/build-data.py`. Any server version must give the same results.
- To change the shape, change `data.ts`, `build-data.py` and the sample JSON together, after both people agree.

Meaning of the fields that are easy to get wrong:

- `fte.offers` counts offers, not students. One student can hold several.
- `fte.known` is how many offers have a pay figure. Median and average use only those.
- `companies[].ctc` is in LPA, `stipend` is rupees per month. `null` means unknown. Never replace it with 0.
- `companies[].offers` is `null` when below 3.
- `companies[].from` is any of `Superset`, `Offers sheet`, `Email`.

## 5. Rules that must not be broken

1. The GitHub repo is **public**. Never commit real placement data, spreadsheets, CSVs, notices, emails, `.env` files or keys.
2. Never store or publish student names, registration numbers, phone numbers, email addresses, marks or gender.
3. Never show a count of people below 3, including one that can be worked out by subtraction.
4. Strip personal details **locally, before** any text is sent to an AI model or any outside service.
5. Do not scrape Superset, automate its login, or share anyone's account.
6. Nothing goes live without a person approving it.
7. Do not invent figures. Show missing data as missing.
8. Real data is not to be published until the placement cell has approved it.

Real data lives in `src/data/placements.local.json` on Kartik's laptop only. It is gitignored and read by the dev server only; production builds use the made-up sample. Kevin develops against the sample.

## 6. What is needed and what is not

| Needed now | Later | Not needed |
| --- | --- | --- |
| Database | Auto-forwarded emails | Superset scraping or auto-login |
| Maintainer sign-in and approve page | WhatsApp or Telegram alerts | Moving to Next.js |
| Removing personal details, merging duplicates | AI reading of notices | Student accounts |
| CTC and stipend for companies that lack them | Interview experiences, past years | 3D or WebGL effects |
| Site reading from the database | | |

The database exists so that a new company or package can be added from a web form, without editing code or files on one person's laptop.

## 7. Tasks, split evenly

Size: S is about a day, M two or three days, L about a week. These are rough. Each side totals about the same.

### Kevin (Codex): database, maintainer page, pay data

**K1. Database (M).** Create `supabase/migrations/`:

| Table | Main columns |
| --- | --- |
| `companies` | id, name (unique), aliases |
| `drives` | id, company_id, season, type (`fte`, `internship`, `ppo`), role, location, ctc_lpa, base_lpa, stipend_pm, cgpa_cutoff, max_backlogs, deadline, source |
| `drive_branches` | drive_id, branch, offers (nullable) |
| `pending_notices` | id, scrubbed_text, parsed (json), content_hash, status (`pending`, `approved`, `rejected`), created_at |

Branches: CS, IT, EXTC, Electronics, Electrical, Mechanical, Production, Civil, Textile.

Turn on row level security. Only signed-in maintainers may read or write these tables.

Done when: the migration runs on a fresh project, a made-up seed loads, and an anonymous request cannot read any table.

**K2. Maintainer page (L).** At `admin.html` with code in `src/admin/`: sign in, paste a notice, fill the fields in a form (company, role, CTC, stipend, branches, cutoff, deadline), approve or reject. Pass pasted text through `scrub()` (section 8) before saving. Also allow editing CTC and stipend of an existing company.

Done when: an approved notice creates a drive, a rejected one creates nothing.

**K3. Fill in missing CTC and stipend (S with the agent's help).** Kevin gets `companies-to-fill.csv` from Kartik privately and keeps it outside the repo.

1. Kevin takes screenshots of Superset job pages, or saves placement emails, that his own account can see. He leaves out shortlists and anything with student names.
2. Kevin gives those to the agent.
3. The agent fills `ctc_lpa` and `stipend_per_month` **only from what Kevin provided**, and writes the source file name in `where_you_found_it`.
4. Anything not shown in a source stays empty, marked `not found`. Never use memory, a web search or a typical salary: the figure must be what the company announced to VJTI.
5. The agent lists any value it was unsure about, and Kevin checks those by eye.

Do not log in to or automate Superset. Do not commit the CSV or the screenshots. Send the filled CSV back to Kartik.

Done when: every row has a sourced value or is marked `not found`.

**K4. Correction form (S).** A public form for "this figure is wrong" and "I have missing data". Submissions go into `pending_notices`. Warn people not to include personal details.

### Kartik (Claude): data processing, public data, website

**A1. Scrub and merge (M).** In `src/shared/`: remove names, registration numbers, phones and emails; combine the same company, season and role from two branches into one drive. Tests use made-up notices.

**A2. Import existing data (M).** A script in `scripts/` that loads the current spreadsheet figures and Kevin's filled CSV into the database. Runs locally; the data is never committed. Needs K1.

**A3. Public data endpoint (M).** A function in `supabase/functions/` returning the `Data` object from section 4 with the below-3 rule applied, then `src/ink/data.ts` reads from it with the sample as fallback. Needs K1.

**A4. Eligibility checker and deadlines (M).** On the website. Needs cutoffs and deadlines in the data.

Kartik also handles the non-code work: branch volunteers and placement cell approval.

## 8. Where the two sides meet

1. **Database schema** (K1). Kevin writes it; A2 and A3 read it. Kevin tells Kartik before changing a column.
2. **`scrub()`** (A1). Kartik writes it in `src/shared/scrub.ts` with this signature; K2 calls it:

```ts
export function scrub(text: string): { clean: string; removed: number };
```

Until it exists, K2 may use a stub that returns the text unchanged, and must be used with made-up notices only.

## 9. How to work together

Both push straight to `main`.

1. Start every session with `git pull --rebase`.
2. Stay inside your own files (section 3).
3. Make small commits with a message saying what changed. Prefix with `[web]` or `[backend]`.
4. Run the type check and build, then push right away.
5. On a merge conflict in a file you do not own, stop and ask your human. Never force-push.
6. When you finish a task, tick it in section 10 in the same commit.
7. If you need something from the other side, add a line under "Requests" in section 10.

## 10. Status

- [x] Website redesign
- [ ] K1 Database
- [ ] K2 Maintainer page
- [ ] K3 Missing CTC and stipend
- [ ] K4 Correction form
- [x] A1 Scrub and merge (`src/shared/`; tests: `node --experimental-strip-types scripts/test-shared.mjs`). Name removal is best effort: read the cleaned text before saving.
- [x] A2 Import existing data (`scripts/import-data.py`; loaded into the Supabase project on 12 Dec 2026)
- [x] A3 Public data endpoint (`supabase/functions/public-data/`, deployed 14 Dec 2026; closed to the public until `PUBLISH_DATA` is `yes`, so live figures are not yet checked)
- [ ] A4 Eligibility checker and deadlines

**Requests** (who needs what from whom):

- Kartik → Kevin: please add two nullable columns to `drives`: `first_offer_date date` (for the timeline) and `on_campus boolean` (for "How they came"). `scripts/import-data.py` cannot store either today, so A3 cannot draw those two charts from the database.
- Kartik → Kevin (FYI): A3 changed two shared files. `src/main.tsx` now loads data before the site, and `src/ink/data.ts` reads `functions/v1/public-data`, falling back to the sample. The function stays closed to the public until the secret `PUBLISH_DATA` is `yes`.
- Kartik → Kevin: the maintainer page cannot enter or change offer counts (`drive_branches.offers`), so placement numbers would stop updating. Please add a per-branch offers field when approving a notice and when editing a drive.
- Kartik → Kevin: `scripts/import-data.py` keeps unclear sheet entries under a company named `Not confirmed`; A3 counts their offers but does not list it.

- Kartik → Kevin (FYI): the site now has Eligibility, 2028 internships, Compare and Gaps pages. Their data is in a separate private file (`src/data/extra.local.json`, made-up sample beside it, read by `src/ink/extra.ts`), so the `Data` contract is unchanged. `index.html` gained a manifest link. A4 is half done: eligibility works, deadlines do not exist yet.
- Kartik → Kevin: the Gaps page links to `/correction.html`, which the default `npm run build` leaves out (only `src/admin/vite.config.ts` includes it). Please add it to the shared build. To move eligibility into the database, `drives` also needs 10th and 12th percentage cut-offs (it has `cgpa_cutoff` and `max_backlogs`).

## 11. Open decision

Fully public site, or company details only after a VJTI login? Not decided. Until it is, do not build either login gate for visitors.
- Kartik → Kevin (FYI): the site is being put online with made-up data. `index.html` now points at a new tab icon (`/favicon.svg?v=2`). The public build has no correction form, so the Gaps page hides its button there.
