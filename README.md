# VJTI Placement Portal - Treasury template skeleton

The current frontend uses the supplied `treasury-management-fintech-landing-page-v1.zip` (Teal Treasury Landing by Kedhareswer Naidu, MIT). Its cream/teal design replaces the earlier dark project-board template.

## Run

Use Node.js 22+:

```powershell
# Run these commands from the project root.
npm ci
npm run dev
```

The app is served on the Local URL printed by Vite. During this session it runs at http://127.0.0.1:5173.

```powershell
npm run typecheck
npm run build
npm run preview
```

## Current UI

- Treasury template navigation, dropdown/mobile menu, cream surfaces, teal type, gold accents, pill buttons, device frame, floating cards and oversized footer wordmark.
- A placement dashboard with Overview / Internships / Results views, season selection, opportunity counts, upcoming drives and status distribution.
- Company search with branch/type/status filters and company detail dialogs.
- Upcoming deadlines/interviews in IST, internship/PPO views, sample offer analytics and season comparisons.
- Eligibility matching by branch, CGPA and active backlogs.
- Ctrl+K / Cmd+K search and a read-only sample moderation draft.
- Responsive table/cards, GSAP hero/scroll motion, reduced-motion support and Lite Mode.

The template's banking actions, transfer forms, insurance claims and pricing sections are not rendered. It is adapted to the placement project rather than a treasury product.

## Data and implementation limits

All companies, compensation, dates and outcomes are fictional UI fixtures. The timeline is anchored to 6 December 2026. Medians describe completed drive packages, not individual or offer-weighted salaries. Offer counts do not represent unique placed students. PPO conversion rates and internship cohort labels are not modeled.

No backend, authentication, database, uploads, AI extraction, approval/publishing, email intake or Telegram integration is connected. There is no direct Superset API integration or scraping. The draft review displays pre-written JSON and never sends or saves it.

## Source

```text
src/App.tsx                              Portal state, utility sections and dialogs
src/components/PlacementDashboard.tsx    Placement dashboard inside the device frame
src/components/ui/teal-treasury-landing.tsx  Supplied template with dashboard/content slots
src/index.css                            Portal styling in the treasury palette
src/data.js                              Fictional records for two seasons
src/lib/drives.js                        Filtering, eligibility, statistics and formatting
vite.config.ts                           React + TypeScript + Vite + Tailwind setup
```

GSAP is used by the supplied template. Its motion is scoped to the component and cleaned up on unmount; Lite Mode bypasses it. The old template theme is not imported or served.

## Credits and next work

Template source: Teal Treasury Landing by [Kedhareswer Naidu](https://kedhar.pages.dev), declared MIT in the supplied README. Author attribution and existing MIT license are retained.

Next milestones: agree launch scope, connect verified notice data, implement secured maintainer access and human review, then add privacy filtering, deduplication and automated intake.
