# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyone with an interest in VJTI placements: final-year students following the live season, juniors planning ahead, and outsiders such as aspirants and parents. The owner chose not to rank one audience over the others.

## Product Purpose

One place to see which companies came to VJTI, what they offered, which branches they hired, who is eligible and what dates are coming up, across all branches.

## Positioning

- All branches in one view, where each branch otherwise sees only its own part.
- Eligibility and dates alongside past results.
- Covers companies announced by email as well as those posted on Superset.

## Operating Context

- Drives reach students through email and through Superset, a campus placement platform. Some may appear in only one.
- Placement results are currently kept in an Excel workbook with one tab per branch.
- The site is student-built and unofficial. Publishing real data needs placement cell approval, which has not been recorded yet.

## Capabilities and Constraints

- The current code is a frontend-only prototype (Vite, React, TypeScript, Tailwind) with fictional data, no backend and no authentication.
- Existing prototype functions: company explorer with search and filters, upcoming dates, internships, analytics, eligibility checker, data desk.
- Never publish student names, registration numbers, emails or gender. Hide counts below 3, including ones that could be worked out by subtraction.
- Missing values stay blank. Offers are not the same as students.
- Do not scrape Superset or use a student's login to collect data.
- Undecided: how email and Superset notices are collected (manual entry for now), and whether drive detail is public or behind a college login.
- Eligibility and date features need cutoffs and deadlines, which the current results workbook does not contain.

## Brand Commitments

- Keep the current scroll animations. The owner considers the rest of the current design too basic.
- Quality reference named by the owner: https://placed-27.pages.dev/ (PICT). Match or exceed its overall design quality without copying it. Simple is acceptable if it looks good.
- A previous redesign with a dark aurora background, gradient headline and rows of similar cards was rejected as generic.

## Evidence on Hand

- 2026–27 results workbook and name-free grouped CSVs, held outside the repository on the owner's machine. They are partial: some CTC, base, stipend and date values are missing, and some "ICICI" entries are unconfirmed.
- Repository data in `src/data.js` is fictional.
- No testimonials, press or official statistics. Do not invent any.

## Product Principles

- Privacy comes before completeness.
- Say what is missing and when data was updated.
- Never present unofficial figures as official.
- One record per drive, whichever channel announced it.

## Accessibility & Inclusion

Must work well on phones and respect reduced-motion settings.
