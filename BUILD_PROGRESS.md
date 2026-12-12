# BULCATHON 2026 Website — Build Progress

Status values: `NOT STARTED` · `IN PROGRESS` · `COMPLETE` · `BLOCKED`

Each step is completed, tested, committed and pushed before the next one starts.
Phase 2 begins only after explicit owner approval of Phase 1.

## Summary

| Step | Title                                                              | Status      |
| ---- | ------------------------------------------------------------------ | ----------- |
| 1.1  | Repository setup and architecture                                  | COMPLETE    |
| 1.2  | Public website and design system                                   | COMPLETE    |
| 1.3  | Registration domain logic and wizard                               | COMPLETE    |
| 1.4  | Admin frontend and demo integration                                | COMPLETE    |
| 1.5  | Phase 1 quality assurance and handover (STOP for approval)         | COMPLETE    |
| 2.1  | Confirm production decisions and set up development infrastructure | NOT STARTED |
| 2.2  | Firestore schema, event content and repositories                   | NOT STARTED |
| 2.3  | Authentication, authorization and upload security                  | NOT STARTED |
| 2.4  | Transactional registration and real payment evidence workflow      | NOT STARTED |
| 2.5  | Real admin operations and content management                       | NOT STARTED |
| 2.6  | Notification delivery, reliability and operational readiness       | NOT STARTED |
| 2.7  | Integration QA, staging and production launch gate                 | NOT STARTED |

### UI redesign (visual amendment, between Phase 1 and Phase 2)

| Checkpoint | Title                                         | Status                         |
| ---------- | --------------------------------------------- | ------------------------------ |
| R0         | Audit and baseline                            | COMPLETE                       |
| R1         | Design foundations and representative preview | COMPLETE — published to `main` |
| R2         | Complete home page and shared public layout   | NOT STARTED                    |
| R3         | Remaining public pages                        | NOT STARTED                    |
| R4         | Registration wizard                           | NOT STARTED                    |
| R5         | Admin and operational states                  | NOT STARTED                    |
| R6         | Final polish, regression and handover         | NOT STARTED                    |

### Official revision (organizer review of 10 Dec 2026)

| Checkpoint | Title                                                        | Status               |
| ---------- | ------------------------------------------------------------ | -------------------- |
| U0         | Audit, scope, conflicts and missing organizer inputs         | COMPLETE             |
| U1         | Dec 10 content catalog, organizers, date, fees, rules        | COMPLETE             |
| U2         | Logos, home hero/stats, Startup + MUN features, DJ banner    | APPROVED             |
| U3         | DJ Night, organizers, fees, rules, sessions, FAQ; navigation | COMPLETE             |
| U4         | Registration intent/tier, DJ-only, CNIC, deck, sender info   | COMPLETE             |
| U5         | Coupon domain, fee summary apply/remove, service adapters    | COMPLETE             |
| U6         | Admin coupons, revised registration review, DJ filter/export | COMPLETE             |
| U7         | Integration, regression, accessibility, privacy review       | COMPLETE             |
| U8         | Preview, changelog, organizer checklist (STOP for approval)  | ACKNOWLEDGED         |
| U9         | Legal pages and Google ownership verification (STOP)         | APPROVED (technical) |

### Phase 2 — production backend (branch `feat/phase2-backend`)

| Checkpoint | Title                                                 | Status                               |
| ---------- | ----------------------------------------------------- | ------------------------------------ |
| Plan       | Architecture, schema, APIs, security, limits (STOP)   | COMPLETE — awaiting approval         |
| P0         | Foundations and function bundling spike               | DONE (MVP)                           |
| P1         | Server core: repositories, auth, rate limits, logging | DONE (MVP)                           |
| P2         | Google Drive storage                                  | DONE (screenshots, pitch files)      |
| P3         | Registration backend and transactions                 | DONE (incl. coupons, Launchpad)      |
| P4         | Live public services in the frontend                  | DONE (MVP)                           |
| P5         | Live admin                                            | DONE (incl. coupons, pitch download) |
| P6         | Hardening and staging QA                              | EMULATOR QA DONE; prod check pending |
| P7         | Go-live gate (STOP)                                   | WAITING FOR OWNER                    |

#### Reviewer instruction tracker (F01–F13)

| ID  | Request                                          | Checkpoint | Status |
| --- | ------------------------------------------------ | ---------- | ------ |
| F01 | Society logos                                    | U1, U2, U3 | DONE   |
| F02 | Date 16 December                                 | U1, U2     | DONE   |
| F03 | Remove "Who: Students from all universities"     | U2         | DONE   |
| F04 | Highlight DJ Night; separate DJ ticket purchase  | U2, U3, U4 | DONE   |
| F05 | Cards show Rs 8,000 prize pool                   | U1, U2, U3 | DONE   |
| F06 | Remove public seat counts                        | U2, U3, U4 | DONE   |
| F07 | Bigger Startup card with benefits                | U2, U3     | DONE   |
| F08 | Bigger MUN card                                  | U2, U3     | DONE   |
| F09 | Social links for all societies                   | U1, U3     | DONE ¹ |
| F10 | Separate social page (DJ Night)                  | U3         | DONE   |
| F11 | Discount coupon in registration and admin        | U5, U6     | DONE   |
| F12 | Sender account details instead of transaction ID | U4, U6     | DONE   |
| F13 | Outsiders give CNIC, not student ID              | U4, U6     | DONE   |

¹ Every society has a social-links slot on the Organizers and FAQ pages; the
links themselves are still to be supplied (open question V1) and show "Social
links coming soon" until then. F06 covers the public site only: organizers
still see seat caps and counts in the admin, as the revision specification
requires capacity to stay private rather than be deleted.

## Step log

### Step 1.1 — Repository setup and architecture

- **Status:** COMPLETE
- **Date:** 2026-12-01
- **Branches:** `main` (baseline `b20cb28`), `phase/1-frontend` (Step 1.1 work)

**Repository setup**

- Confirmed project root `D:/BSIT/BULCATHON` (no nested repository), remote
  `origin` → `github.com/MuhammadUsamaProgrammer/BULCATHON` (empty, public),
  GitHub CLI authenticated as the repository owner.
- Verified commit identity: the configured email is linked to the owner's
  GitHub account (checked against an existing repository's commit metadata).
- Excluded private planning documents and local tool/editor workspace files via
  the local-only `.git/info/exclude`.
- Baseline commit pushed to `main`; Phase 1 branch `phase/1-frontend` created.

**Implemented**

- Toolchain: Vite 8, React 19, TypeScript 6 strict, React Router 8, Tailwind 4,
  ESLint 9 (typescript-eslint strict, React Hooks, jsx-a11y), Prettier, Vitest.
- GitHub Actions CI: `npm ci`, format check, lint, type-check, tests, build;
  read-only permissions; no deployment or secrets.
- Brand assets imported (original banner + WebP derivatives + social preview).
- Design tokens, base styles and UI primitives (Button, ButtonLink, Badge, Card,
  Container, SectionHeading, Notice, loading/error/empty states).
- Canonical content: 11 competitions, 5 societies, 2 free sessions, RIZQ Little
  Stars (hidden), fees, prizes, capacity, extra fields, clash group, registration
  and payment settings, FAQs — unknowns `null`/unconfirmed.
- Domain helpers: PKR formatting, content selectors, event-date timing and
  countdown gating (timezone-aware), capacity, FAQ token resolution.
- Content validation: duplicate IDs, slugs, society references, fee sanity,
  team ranges vs. fee basis, prizes, caps, judging weights, clash groups,
  timestamps, contact links, payment gate, FAQ tokens.
- Service contracts with typed results; mock content service; services and
  content providers with loading and error/retry states.
- Routing: public layout (skip link, sticky header with accessible mobile menu,
  footer), admin layout (lazy-loaded, labelled demo), all specification routes
  with data-driven shells, route error boundary, app error boundary, branded 404.

**Gate results** (all run on 2026-12-01)

| Check          | Command                                                   | Result                                                     |
| -------------- | --------------------------------------------------------- | ---------------------------------------------------------- |
| Formatting     | `npm run format:check`                                    | Pass                                                       |
| Lint           | `npm run lint` (`--max-warnings=0`)                       | Pass, 0 problems                                           |
| Types          | `npm run typecheck`                                       | Pass                                                       |
| Tests          | `npm test`                                                | 8 files, 82 tests passed                                   |
| Build          | `npm run build`                                           | Pass; admin pages emitted as separate chunks               |
| Dev server     | `vite` + HTTP probe of 11 routes                          | All 200                                                    |
| Preview server | `vite preview` + HTTP probe of 11 routes                  | All 200 (deep links served)                                |
| Viewports      | Playwright + Chrome, 10 routes × 320/375/768/1024/1440 px | No horizontal overflow, one H1 per page, no console errors |

Gate criteria verified by tests: 11 competition IDs; fee tiers per the brief;
Rs 88,000 prize pool; 5 societies; 2 free sessions; category counts
4/1/1/1/4; unknown date hidden from the countdown ("Date to be announced");
base routes render; README contains setup commands.

**Commits on `phase/1-frontend`**

| SHA           | Message                                                              |
| ------------- | -------------------------------------------------------------------- |
| `dd3fab2`     | build(tooling): set up vite react typescript toolchain and ci        |
| `9a45791`     | feat(content): model canonical event content with validation         |
| `71da47e`     | feat(ui): add design tokens and base ui primitives                   |
| `e5866a7`     | feat(services): add mock content service behind injectable contracts |
| `eaa3fa1`     | feat(core): establish routing, layouts and route shells              |
| (this commit) | docs(progress): record step 1.1 checkpoint                           |

Each commit above was checked out in a clean worktree: lint, type-check,
tests and build pass at every commit (3 → 57 → 57 → 64 → 82 tests). The
baseline progress/decision documents predate Prettier and are reformatted in
the checkpoint commit.

**Issue found and fixed during the step:** at 320 px the header's Register
button ignored its `hidden` class because `clsx` does not resolve Tailwind
conflicts; `cn()` now uses `tailwind-merge`.

**Limitations / carried forward**

- Public pages are data-driven shells; full designs are Step 1.2.
- Registration and admin screens show demo placeholders; built in Steps 1.3–1.4.
- Voice-note requirements (DECISIONS Q1) still unconfirmed.

**Next step:** 1.2 — Public website and design system.

### Step 1.2 — Public website and design system

- **Status:** COMPLETE
- **Date:** 2026-12-01
- **Branch:** `phase/1-frontend` (from checkpoint `d4fec29`; CI action update `3fd9bdd`)

**Implemented**

- Home: hero with banner artwork, organizer line, date/venue chips, Register Now and
  Explore Competitions CTAs, countdown only for a confirmed start time (live / ended
  states instead of negative numbers); derived stats strip; category chips linking to
  filtered listings; all 11 competition cards; two Free Entry session teasers;
  organizer and collaborator society strip; social ticket highlight with
  config-derived prices; RIZQ Little Stars block only when confirmed and visible.
- Competitions: All / Tech / Creative / Business / Debate / Gaming toggle filters with
  counts, URL-synced category, search, live result summary, empty state with reset.
- Competition cards: icon, category badge, society credit with neutral monogram,
  summary, entry format, winner prize, BULC / outsider fees with social notes and fee
  basis, demo-labelled seat meter for capped competitions, closed / sold-out labels.
- Shared detail template for all 11 slugs: breadcrumb, badges, tagline, society
  credit, five content sections with "Details coming soon", key facts (entry and team
  size, duration, seats, fees, prizes, award basis), RIZQ package with disclaimer,
  Gaming Arena cross-links, and a register CTA that is disabled with a stated reason
  when closed or sold out.
- Sessions (reusable speaker card, "Speakers to be announced"), Societies (organizer
  and collaborators, description placeholders, linked activities, links only when
  supplied), FAQ & Contact (accessible accordion, token-resolved prices, `#contact`
  with "Coming soon" contact cards).
- Domain: fee and prize display descriptions, registration status rules, category
  parsing and search matching. UI: Accordion, category tones, 44 px header targets.

**Gate results** (all run on 2026-12-01)

| Check          | Command                                                                                      | Result                                                     |
| -------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Formatting     | `npm run format:check`                                                                       | Pass                                                       |
| Lint           | `npm run lint`                                                                               | Pass, 0 problems                                           |
| Types          | `npm run typecheck`                                                                          | Pass                                                       |
| Tests          | `npm test`                                                                                   | 13 files, 134 tests passed                                 |
| Build          | `npm run build`                                                                              | Pass                                                       |
| Browser sweep  | Playwright + Chrome on `vite preview`: 18 routes (all 11 details) × 320/375/768/1024/1440 px | No horizontal overflow, one H1 per page, no console errors |
| Reduced motion | Same, with `prefers-reduced-motion: reduce`                                                  | Ambient animations collapse to ~0 s                        |

Verified by tests: filters return Tech 4, Creative 1, Business 1, Debate 1, Gaming 4
and All 11 with no duplicate cards and focus kept on the pressed filter; deep links
and invalid-category fallback; every detail route renders with the correct register
deep link; "Details coming soon" for missing sections; sold-out, closed and
globally closed CTAs are disabled with reasons; countdown hidden while the date is
TBC and shown once confirmed; RIZQ Little Stars hidden until confirmed; no `#`,
empty or unnamed links on any public route; FAQ accordion state and resolved prices.

**Issues found and fixed during the step**

- Detail pages overflowed at 320 px (grid track sized to min-content) — fixed with
  `minmax(0,1fr)` columns.
- Header logo (28 px) and desktop nav links (33 px) were below 44 px — enlarged.
- Card link accessible names lost a space ("View detailsfor …") — explicit labels now.

**Limitations / carried forward**

- Seat counts are demo values from the mock service; registrations feed them in 1.3.
- Inline links inside sentences stay text-sized (exempt from target-size guidance).
- Society logos, descriptions and links are placeholders until supplied (Q8).

**Next step:** 1.3 — Registration domain logic and wizard.

### Step 1.3 — Registration domain logic and wizard

- **Status:** COMPLETE
- **Date:** 2026-12-01
- **Branch:** `phase/1-frontend` (from checkpoint `2547b57`)

**Implemented**

- Domain rules first, with unit tests (`src/domain/registration`): fee engine
  (line items, total, config version, notices, explicit policy errors), email and
  phone normalization, participant/team/extras/payment validation, clash and
  duplicate detection across registrants and team members, status transitions,
  request builder that drops stale fields, and full request validation.
- Shared in-memory demo store backing the content and registration services, so a
  submission immediately updates public seat counts and clash checks. The mock
  registration service re-validates, checks open state, deadline and capacity,
  re-quotes against the acknowledged fee, checks conflicts and is idempotent.
  Successful submissions create one Pending verification record and a simulated
  email event. No network calls.
- Synthetic fixtures and deterministic demo scenarios with reset: CTF last seat,
  CTF sold out, clash, closed competition, global close, deadline passed,
  submission failure (retry succeeds), fee change mid-registration.
- Seven-step wizard: participant type (with social-only affiliation), personal
  details (BULC enrollment number / optional outsider student ID), competition
  (status- and seat-aware choices, Launchpad team of 1–4, PUBG squad of exactly 4,
  optional gaming / MUN fields), social ticket (add-on, included or policy TBC),
  fee summary with edit links and re-acknowledgement on fee changes, mock payment
  (synthetic transaction ID, screenshot with preview/replace/remove), demo
  confirmation (ID, copy, status, next steps, email simulation, print receipt).
- Accessibility: labelled fields with linked hints and errors, focus moves to the
  step heading on navigation and to the first invalid field on errors, live
  status for checks and submission, keyboard-native choice cards.
- Deep links `?competition=<slug>` and `?mode=social` validated; no PII in URLs.

**Gate results** (all run on 2026-12-01)

| Check               | Command / method                                                      | Result                                                                  |
| ------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Formatting          | `npm run format:check`                                                | Pass                                                                    |
| Lint                | `npm run lint`                                                        | Pass, 0 problems                                                        |
| Types               | `npm run typecheck`                                                   | Pass                                                                    |
| Tests               | `npm test` (run twice)                                                | 21 files, 262 tests passed both times                                   |
| Build               | `npm run build`                                                       | Pass; wizard in its own chunk (14 kB gzip), no size warning             |
| Browser walkthrough | Playwright + Chrome, detail → CTA → 7 steps → submit, at 320/375/1440 | Rs 800 total; ID issued; CTF seats 23 → 22 on the public page; 0 errors |
| Browser sweep       | 18 routes × 5 widths, reduced motion                                  | No overflow, one H1 per page, no console errors                         |
| Print               | Print media emulation of the receipt                                  | Dark-on-light receipt without site chrome                               |

Section 12.1 fee matrix: every scenario is encoded in `fees.test.ts` and passes,
including flat team fees, outsider coverage flags, and explicit errors for mixed
teams and BULC team social add-ons. Section 12.2 scenarios covered by tests:
preselection, invalid query fallback, affiliation-specific fields, Launchpad 1/4
vs 0/5, PUBG 3/4/5, duplicate members (captain counted once), email-or-phone
clashes including team members, social-only outside clash groups, missing
evidence, invalid/oversized files, CTF 24/25 → 1 then sold out, idempotent retry,
closed/global/deadline, fee change requiring acknowledgement, network failure
with safe retry, double-click submit producing one record, and no `fetch` calls.

**Issues found and fixed during the step**

- Mobile stepper's hidden back buttons kept `w-full`, widening the page by ~42 px
  per completed step at 320 px — width now applies on desktop only.
- Payment field squeezed beside its helper button, file actions and long IDs and
  emails overflowed at 320 px — layouts stack and wrap.
- The wizard grid sized to min-content on mobile — `minmax(0,1fr)` columns.
- Printed receipt sat in the stepper's column — block layout for print.
- Step errors were listed twice (inline and in the summary) — inline only.

**Post-checkpoint test reliability fixes** (after `29e3c5e`)

- A cold-checkout run of `d5f212e` showed 2 failures that passed on re-run;
  test timeout raised to 15 s (`9287e00`).
- A later local full-suite run showed 2 wizard tests failing at ~1 s. They were the
  first to render the lazy-loaded registration chunk, and Testing Library's 1 s
  `findBy*` timeout could expire under parallel load. That run's push was not
  gated on the local result (CI on GitHub passed for `9287e00`). Fixed by raising
  Testing Library's async timeout to 5 s; verified with 5 consecutive full runs
  and 2 rounds of two concurrent full runs (all 262 tests passing each time).

**Limitations / carried forward**

- Demo data resets on page reload; use in-app links (e.g. "Open the organizer
  demo") to keep state between public and admin screens.
- Policies flagged in DECISIONS (Q11, Q12, Q16–Q18) remain proposals.

**Next step:** 1.4 — Admin frontend and demo integration.

### Step 1.4 — Admin frontend and demo integration

- **Status:** COMPLETE
- **Date:** 2026-12-01
- **Branch:** `phase/1-frontend` (from checkpoint `6d43f1b`)

**Implemented**

- Admin domain rules with tests: search (ID, name, email, phone, team members),
  competition/status filters, sorting, pagination, status counts, per-competition
  CSV columns with RFC 4180 quoting, BOM and formula neutralization, settings
  validation (no cap below holds) and Asia/Karachi deadline conversion.
- Admin and auth service contracts with Phase 1 mocks on the shared demo store:
  session-checked operations, pending → confirmed/rejected only, required
  rejection reason, status history, one simulated email per decision, seat and
  clash release on rejection, exports and settings that the public site and
  wizard respect immediately.
- Screens: labelled demo sign-in with route guard and sign-out; dashboard with
  status totals, CTF seat meter, per-competition breakdown and CSV downloads, and
  a searchable, filterable, sortable, paginated registration list; registration
  review with participant/team/extras, fee snapshot, payment evidence (metadata
  only), status history, email events and approve/reject in modal dialogs;
  settings for global switch, deadline, per-competition toggles and caps, plus
  read-only clash groups, a content-source note and demo reset.
- Reusable modal dialog (native `<dialog>`), icon-plus-text status badges.
- README: demo walkthrough, documented CSV columns, privacy notes.

**Gate results** (all run on 2026-12-01)

| Check               | Command / method                                                                                                                            | Result                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formatting          | `npm run format:check`                                                                                                                      | Pass                                                                                                                                                             |
| Lint                | `npm run lint`                                                                                                                              | Pass, 0 problems                                                                                                                                                 |
| Types               | `npm run typecheck`                                                                                                                         | Pass                                                                                                                                                             |
| Tests               | `npm test` (run three times) and `npm run check`                                                                                            | 25 files, 299 tests passed every run                                                                                                                             |
| Build               | `npm run build`                                                                                                                             | Pass, no size warning                                                                                                                                            |
| Browser walkthrough | Playwright + Chrome at 1440 and 320 px: wizard submit → "Open the organizer demo" → sign in → find → approve → CSV → settings → public page | Entry found and approved; dialog modal, focus returned on Escape; CSV has BOM and the entry; closing CTF shows on the public page; no overflow; 0 console errors |

Gate criteria verified: a public submission appears in admin; approval confirms
it and keeps its seat; rejection releases the seat (public count 22 → 23) and the
clash lock (same identity can register again); CTF availability updates; filters,
search, pagination and CSV outputs work; competition toggles, global switch and
deadline close registration on the public site and wizard; caps below holds are
refused; the admin is visibly labelled as a non-production demo.

**Limitations / carried forward**

- Demo state is in memory; reloading resets it (use in-app links).
- Screenshot preview shows metadata only, by design for Phase 1.
- Role/society-scoped access, audit logs and content editing are Phase 2 (Q18).

**Next step:** 1.5 — Phase 1 quality assurance and handover.

### Step 1.5 — Phase 1 quality assurance and handover

- **Status:** COMPLETE — stopped for owner approval before Phase 2
- **Date:** 2026-12-01
- **Branch:** `phase/1-frontend` (from checkpoint `f27d1ec`)

**Implemented**

- Playwright end-to-end suite against the production build: the full participant
  to organizer journey, ten registration and routing scenarios, axe WCAG 2.1 A/AA
  scans (public pages, wizard with errors, admin screens and dialogs), keyboard,
  focus, mobile menu and reduced-motion checks, and a responsive sweep of 21 routes
  at five widths with screenshots saved locally.
- CI job running the end-to-end suite after verification.
- Accessibility fixes found by axe (`d499d8e`): logo link label-in-name, demo
  button names, underlined in-text links.
- QA report: `docs/PHASE1_QA_REPORT.md`; README updated with the end-to-end script
  and Phase 1 status.

**Gate results** (all run on 2026-12-01)

| Check            | Command / method                            | Result                                                                                                                                                                |
| ---------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full check       | `npm run check`                             | Formatting, lint, types pass; 299 unit/component tests pass; build passes                                                                                             |
| End-to-end       | `npm run test:e2e` (run twice locally)      | 33 passed both runs                                                                                                                                                   |
| Accessibility    | axe-core in the end-to-end suite            | 0 violations                                                                                                                                                          |
| CI               | GitHub Actions run 46690386662 on `b365e89` | Both jobs passed, including end-to-end on Linux Chromium                                                                                                              |
| Phase 1 boundary | Source and dependency review                | No Firebase SDK or config, no network calls, no external URLs, no payment destinations, `liveRegistrationEnabled: false`, demo-only admin sign-in, no secrets tracked |

**Phase 1 exit criteria:** every Phase 1 step is complete; all required screens
work in a browser; fee rules and mock workflows pass their tests; canonical content
is complete to the extent provided; the project runs locally from the README.

**Next step:** Phase 2 (Step 2.1) — not started. It begins only after the owner
approves Phase 1 and authorizes Phase 2.

### Test deployment preparation — Vercel (owner request)

- **Status:** COMPLETE (the Vercel import itself is done by the owner)
- **Date:** 2026-12-01
- **Scope:** prepare the Phase 1 demo for a shareable test link before Phase 2.

**Implemented**

- `vercel.json`: SPA rewrite for deep links, security headers with a
  Content-Security-Policy, `noindex`, long-term caching for hashed assets only.
- Absolute `og:image` / `og:url` at build time from Vercel's production domain or
  `VITE_SITE_URL`, so shared links show the event banner.
- Site-wide "Preview build" banner while live registration is disabled.
- README: Vercel deployment steps and what the configuration does.

**Verification** (2026-12-01)

| Check                                                                                 | Result                                                                         |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `npm run check`                                                                       | Pass; 301 unit/component tests                                                 |
| End-to-end suite behind a local server applying the `vercel.json` headers and rewrite | 33 passed                                                                      |
| CSP sweep of 11 routes plus an image preview                                          | No CSP violations or console errors; `blob:` previews load                     |
| Response headers                                                                      | CSP on every response; immutable cache only on hashed assets; brand images 1 h |
| Social tags                                                                           | Absolute URLs when a site origin is known; relative otherwise                  |

### Phase 1 merge into `main`

- **Date:** 2026-12-01
- **Owner decision:** merge Phase 1 into `main` so Vercel's production branch
  serves the test build. Phase 2 remains not started until authorized.
- **Method:** pull request from `phase/1-frontend`, merged by fast-forward so all
  step commits keep their SHAs and author.

## UI redesign log

The redesign replaces the visual layer only. Routes, canonical content, fee and
registration rules, admin operations, service contracts and the Phase 1 mock
boundary stay unchanged. Firebase remains out of scope.

### R0 — Audit and baseline

- **Status:** COMPLETE
- **Date:** 2026-12-02
- **Branch:** `design/ui-refresh`, created from `main` at `ff4a712`. `main` is the
  Vercel production branch for the shared test link, so redesign checkpoints
  stay on this branch until the owner approves a merge.
- **Remote / identity:** `origin` = `github.com/MuhammadUsamaProgrammer/BULCATHON`;
  commits use the owner's existing Git identity (DECISIONS R2).
- **Phase:** Phase 1 complete and merged; Phase 2 not authorized. Mock services only.

#### Stack (detected from `package.json`)

React 19, TypeScript 6 (strict), Vite 8, React Router 8, Tailwind CSS 4 (`@theme`
tokens in `src/styles/index.css`), Lucide icons, self-hosted Inter and Space
Grotesk via Fontsource, Vitest + Testing Library, Playwright + axe. The test
build's CSP allows only same-origin resources, so fonts and artwork must stay
self-hosted.

#### Baseline checks

| Check                                                                  | Result                                                                                                     |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run check` (format, lint, typecheck, test, build)                 | Pass — 25 files, 301 unit/integration tests                                                                |
| `npx playwright test` (journeys, scenarios, axe, 320–1440 px overflow) | Pass — 33 tests                                                                                            |
| CI on `ff4a712`                                                        | Pass                                                                                                       |
| Baseline screenshots                                                   | Home, listing, Vibe Coding detail, registration, admin at 1440 px and 390 px (kept locally, not committed) |

Existing failures: none in the project. Local environment note: on Windows,
Vitest must be started from the upper-case drive path (`D:\…`); starting it
from a lower-case `d:` path loads two module instances and every suite fails
with "failed to find the current suite". CI is unaffected.

#### Generic visual patterns found (to replace)

| Pattern                                                   | Source                                                                                                                                               |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dark navy/purple canvas on every page, incl. forms/admin  | `src/styles/index.css` tokens (`canvas`, `surface`, `fg`), `color-scheme: dark`                                                                      |
| Glow shadows on cards, hero banner, dialogs               | `--shadow-glow-*`; `Card`, `Hero`, `SocietyCard`, `Dialog`                                                                                           |
| Gradient primary buttons, gradient nav underline, stepper | `bg-action` / `bg-brand`; `buttonStyles`, `Header`, `Footer`, `Stepper`, `SeatIndicator`, `CategoryFilter`                                           |
| Gradient text                                             | `text-gradient`; `Hero`, `Wordmark`, `CompetitionDetailPage`, `NotFoundPage`                                                                         |
| Circuit grid and drifting blurred blobs                   | `bg-circuit`, `animate-drift`, `blur-3xl`; `Hero`, `PageHeader`, `SocialTicketHighlight`, `CompetitionDetailPage`, `CommunityProgramCard`            |
| Glassmorphism (translucent surfaces + backdrop blur)      | `Header`, `Hero` pills, `SocialTicketHighlight`, secondary buttons, `Dialog`, `Countdown`                                                            |
| Wide-tracked uppercase eyebrows on every section          | `SectionHeading`, `Hero`, `PageHeader`, `Footer`, wizard                                                                                             |
| Repeated composition                                      | Centered banner → headline → pills → two CTAs; 11 identical icon-in-square cards; two identical session cards; every section on the same dark canvas |

#### Reuse, do not rebuild

Shared primitives (`Button`/`ButtonLink`, `Card`, `Badge`, `SectionHeading`,
`Container`, `Accordion`, `Dialog`, `Notice`, form fields, `Stepper`), layouts
(`PublicLayout`, `AdminLayout`, `Header`, `Footer`), event components
(`CompetitionCard`, `FeeTable`, `SeatIndicator`, `SessionCard`, `SocietyCard`,
`SocialTicketHighlight`), domain helpers (`getEventStats`, `describePrizes`,
`formatPKR`, `getEventTiming`) and all hooks/services. Their behaviour, props
used by tests, accessible names and query strings stay as they are.

#### Theme migration approach

Replace the token set in `src/styles/index.css` in place with semantic light
tokens plus a small set of brand-surface tokens, then restyle the shared
primitives so pages inherit the change. Remove the neon utilities once no
component uses them. No second theme, no parallel component library, no new
UI framework.

#### Design-skill workflow

The owner-supplied UI/UX skill is present at `.claude/skills/ui-ux-pro-max/`
(local only, excluded from Git). Its scripts were reviewed before use: standard
library only, local CSV reads, writes only when persisting. Python 3.14 runs it
(`python -B …/scripts/search.py --help` succeeds). Private specifications, the
skill and generated design-system drafts are excluded locally via
`.git/info/exclude`; curated decisions go to `DECISIONS.md` and project docs.

#### Plan

R1 foundations and home preview (stop for owner visual approval) → R2 home and
shared layout → R3 remaining public pages → R4 registration → R5 admin → R6
polish, regression and handover. Each checkpoint: checks, rendered review,
commit, push, CI verification.

### R1 — Design foundations and representative preview

- **Status:** COMPLETE — published to `main` (live site) at the owner's request on
  2026-12-02. R2 starts on the owner's go-ahead.
- **Date:** 2026-12-02
- **Direction:** "Festival Editorial" (DECISIONS D1–D8, `docs/DESIGN_SYSTEM.md`).
  Two directions were prototyped as static first-screen comps and compared at
  1440 px before implementation; only the chosen one was built.

#### Implemented

- Token system in `src/styles/index.css`: paper canvas, brand ink, one blue
  action colour, category fills, status colours, radii, shadows, motion; an
  `on-ink` scope for dark brand sections; the `notch` signature shape. Phase 1
  names are kept as aliases and the gradient/glow/circuit utilities are
  neutralized until R6 removes them.
- Typography: Bricolage Grotesque (display) replaces Space Grotesk; Inter kept.
- Shared foundations: Button, Card, Badge, SectionHeading (+ Eyebrow),
  Container, form fields and choice cards, Notice, filter chips, fee table.
- Header (ink, cyan active marker), footer (brand-ink block), preview notice,
  text wordmark and a `Tagline` component (brand-coloured full stops).
- Home preview: poster hero with the intact banner and category blocks; stats
  band with the prize pool as focal figure; editorial competitions intro;
  competition cards with original artwork for all 11 competitions; distinct
  ink and amber feature panels for the two free sessions.
- Removed decorative blobs, circuit overlays and gradient panels site-wide.
- Societies, social and community sections, and the other public, registration
  and admin pages, inherit the new tokens; their full redesign follows in R2–R5.

#### Verification

| Check                                                            | Result                                                                                                                     |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Format, lint, type-check                                         | Pass                                                                                                                       |
| Unit / integration tests                                         | 301 passed                                                                                                                 |
| Production build                                                 | Pass. Main chunk 509 kB raw (baseline 494 kB), now just over Vite's 500 kB advisory warning; code splitting reviewed in R6 |
| End-to-end (journeys, scenarios, axe A/AA, overflow 320–1440 px) | 33 passed                                                                                                                  |
| Home overflow at 320, 375, 390, 768, 1024, 1440, 1920 px         | None                                                                                                                       |
| Keyboard focus on ink header and hero                            | Visible 2 px outline on every stop                                                                                         |
| Rendered review                                                  | Home at 1440, 768, 390 px; registration and admin at 1440 px                                                               |

Test change: the reduced-motion end-to-end check now targets the new entrance
animations (`.animate-rise`, `.animate-settle`) because the ambient drifting
blobs it previously checked were removed; the assertion is unchanged.

### R1 merge into `main`

- **Date:** 2026-12-02
- **Owner decision:** publish the R1 redesign on the live Vercel site
  (`main` is Vercel's production branch).
- **Method:** pull request from `design/ui-refresh`, merged by fast-forward so
  every commit keeps its SHA and author. CI passed on the merged commit before
  the push to `main`.
- **Live state:** new design system, header, footer, home hero, stats,
  competition artwork and session features. Societies, social and community
  sections and the other pages use the new tokens and are fully legible; their
  dedicated redesign follows in R2–R5.

## Official revision log (organizer review of 10 Dec 2026)

The organizers reviewed the live site and sent 13 explicit changes (F01–F13)
together with an updated event brief dated 10 Dec 2026. The brief replaces the
30 Nov content, rules, fees and organizer assignments; the 13 instructions win
wherever they conflict with it. Earlier specifications still govern
architecture, quality, Git workflow and the Phase 1 / Phase 2 boundary.

### U0 — Audit, scope and baseline

- **Status:** COMPLETE
- **Date:** 2026-12-11
- **Branch:** `feat/official-review-dec10`, created from `design/ui-refresh` at
  `65679a0`, which is identical to `main` and to the live Vercel build. `main`
  stays untouched until the owner approves a release.
- **Remote / identity:** `origin` = `github.com/MuhammadUsamaProgrammer/BULCATHON`;
  the owner's existing Git identity (DECISIONS R2).
- **Phase:** Phase 1 complete; Phase 2 (Firebase) **not authorized**. The whole
  revision is therefore built on typed mock services with synthetic data only.
  No Firebase SDK, configuration, secrets or cloud resources are added.
- **CI:** `push` triggers now include `feat/**` so every revision checkpoint is
  verified on GitHub (format, lint, types, tests, build, then end-to-end).

#### Baseline (before any revision change)

| Check                                                 | Result                                                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check` (format, lint, types, tests, build)   | Pass — 25 files, 301 tests; existing 500 kB chunk advisory only                                                                       |
| `npx playwright test` (journeys, scenarios, axe A/AA) | Pass — 33 tests                                                                                                                       |
| CI on `65679a0`                                       | Pass (run 46816905164)                                                                                                                |
| Live site                                             | `https://bulcathon.vercel.app` returns 200, serves `65679a0`                                                                          |
| Before screenshots                                    | Home, competitions, Launchpad detail, societies, sessions, FAQ and register at 1440 and 390 px; no horizontal overflow (kept locally) |

Local environment issues found and fixed (not project defects): the new private
revision specification failed `format:check` until it was added to the local
`.git/info/exclude` with the raw logo sources; a stale Vite preview lock from
2 Dec (its PID now reused by a Windows service) blocked Playwright's web server
and was removed from `node_modules/.vite/lock`.

#### Current architecture (reused, not replaced)

React 19, TypeScript 6 strict, Vite 8, React Router 8, Tailwind 4, Lucide,
Vitest + Testing Library, Playwright + axe. Canonical content lives in
`src/data/eventContent.ts` (typed by `src/domain/types.ts`, validated by
`validateEventContent`). Pure domain rules in `src/domain` (fees, validation,
conflicts, request builder, admin queries, CSV). UI depends on service contracts
in `src/services/contracts`, with in-memory mocks over a shared demo store.

Routes today: `/`, `/competitions`, `/competitions/:slug`, `/sessions`,
`/societies`, `/register` (`?competition=<slug>`, `?mode=social`), `/faq`,
`/admin/login`, `/admin`, `/admin/registrations/:id`, `/admin/settings`, 404.
There is no standalone social page; the social ticket link is
`/register?mode=social`.

#### Conflicts between the current build and the revision

| Area              | Current build                                                                                                                                                                                                              | Required                                                                                                                    | Where                                                                         |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Date              | `2026-12-17` proposed, unconfirmed; "Date to be announced"; countdown hidden (D8)                                                                                                                                          | 16 Dec 2026 confirmed; date-only display; countdown to event day (00:00 PKT), never negative                                | `eventContent.ts`, `eventDate.ts`, Hero, Footer, tests                        |
| Societies         | 5; TEDTalk credited to GDGoC; names "Debates Society BULC", "Canva Student Chapter BULC"; role "collaborator"; neutral monograms                                                                                           | 6 with TEDx Bahria University (runs TEDTalk); official names; "co-organizer"; supplied logos; university mark separate      | `eventContent.ts`, `SocietyCard`, `SocietyLogo`, Footer, Home                 |
| Divisions         | Category "Business"                                                                                                                                                                                                        | "Startup" (legacy id handled explicitly)                                                                                    | types, categories, filters, art                                               |
| Hero / stats      | "Who: Students from all universities"; "Open to all universities" stat; no divisions stat                                                                                                                                  | 11 competitions · 5 divisions · Rs 88,000 · 6 societies; no "Who" block                                                     | `Hero.tsx`, `StatsStrip.tsx`                                                  |
| Cards             | Winner Rs 5,000                                                                                                                                                                                                            | "Rs 8,000 Prize Pool"; split on details                                                                                     | `CompetitionCard`                                                             |
| Seats             | Public seat meter ("23 of 25 seats left"), CTF "Limited to 25 seats" rule, seat-aware wizard choices, sold-out labels                                                                                                      | No public counts or scarcity; neutral "Registration closed"; caps kept internally                                           | `SeatIndicator`, `CompetitionCard`, detail page, `CompetitionStep`, CTF rules |
| Social            | "The BULCATHON Social", social ticket, `social_only` mode                                                                                                                                                                  | DJ Night, dedicated `/dj-night`, DJ-only intent; legacy alias kept                                                          | `SocialTicketHighlight`, wizard, fees, admin, FAQ                             |
| Featured formats  | 11 identical cards                                                                                                                                                                                                         | Larger Launchpad Live and MUN features; substantial DJ Night feature                                                        | Home, listing                                                                 |
| Rules             | Cloud Quest PDF workflow, lab list and round timings; Vibe "2–3 hours"; Launchpad 5+3 min pitch and old criteria; MUN "Full day"; Data Hackathon and Graphic Design "coming soon"; games one-liners; no general rules page | Full Dec 10 rules for all 11; old unconfirmed timings removed; `/rules` linked from every detail                            | `eventContent.ts` sections                                                    |
| Event format copy | "parallel within a window of up to 5 hours; MUN all day"                                                                                                                                                                   | Not in the Dec 10 brief — removed                                                                                           | `event.format`, FAQ                                                           |
| RIZQ Little Stars | Hidden community block and code paths                                                                                                                                                                                      | Removed from public lineup; no registration                                                                                 | `community`, `CommunityProgramCard`, Home, Societies, Sessions                |
| Speakers          | "Speakers to be announced"                                                                                                                                                                                                 | Speaker cards hidden until added                                                                                            | `SessionCard`, `SessionFeature`, Sessions                                     |
| Payment           | Required transaction ID                                                                                                                                                                                                    | Sender account details (name, provider, last 4 by default); screenshot kept                                                 | types, validation, `PaymentStep`, admin, export, fixtures                     |
| Outsider identity | Optional student ID upload                                                                                                                                                                                                 | CNIC number (13 digits / `12345-1234567-1`), masked; no upload                                                              | types, validation, `PersonalDetailsStep`, admin, export                       |
| Launchpad         | Team name, startup name, short description                                                                                                                                                                                 | Plus required pitch deck and optional prototype link / visuals; description covers problem, solution, beneficiaries, impact | `CompetitionStep`, types, validation                                          |
| PUBG              | Required squad name and in-game IDs                                                                                                                                                                                        | Squad identified by captain's name; 4 players' names, phones, universities; in-game IDs optional                            | `eventContent.ts`, `CompetitionStep`                                          |
| Coupons           | None                                                                                                                                                                                                                       | Scoped fixed/percentage codes, apply/remove, admin management, redemption snapshots                                         | new domain, wizard, admin                                                     |
| Pages             | No DJ Night, fees, rules pages; organizers at `/societies`                                                                                                                                                                 | `/dj-night`, `/organizers` (with `/societies` alias), `/fees-prizes`, `/rules`                                              | routes, navigation                                                            |
| Copy              | "register your seat" in the brief's invitation                                                                                                                                                                             | "register" (F06)                                                                                                            | Home                                                                          |
| Asset caching     | `vercel.json` gives every non-`brand/` file under `/assets/` a one-year immutable cache                                                                                                                                    | Unhashed society logos must not be cached immutably                                                                         | `vercel.json` (handled in U2)                                                 |

#### Logo assets

All seven supplied files were opened and match the mapping in the revision
document. Notes for U2: TEDx (1254²) and GDGoC (1254²) are white lettering on
black and need dark tiles; Canva (784²) is a circular gradient mark; Debating
Society (712×710) is a navy mark on an off-white circle; RIZQ (1000²) is on
white; the OWASP file (688×1532) has a **baked-in checkerboard** and must be
cropped to a clean circular asset (source kept untouched); the Bahria
University mark is only 200×200 and is used small. No image library is
installed; processing will use the project's existing Playwright/Chrome canvas,
with no new dependency.

#### Organizer inputs still required (not invented)

Official social URLs for all six societies · payment receiving accounts ·
sender account identifier scope · coupon policy, zero-payable and redemption
rules · mixed BULC/outsider team fees and per-member DJ entitlement · schedule
and clash groups, and whether the CTF cap of 25 still applies · event start and
DJ Night time, speakers, contact details, refund and deadline policy · CNIC
per-member scope, privacy notice and retention · pitch deck limits and visual
formats · whether non-student outsiders may buy DJ-only tickets · higher-
resolution university and clean OWASP artwork. Each is tracked as an open
question in `DECISIONS.md` (V-series).

**Commit:** `1112179` (`docs(review): record official revision scope`), pushed to
`origin/feat/official-review-dec10`; CI run 48748092383 passed both jobs.

**Next checkpoint:** U1 — Dec 10 content catalog, organizers, date, fees and
rules.

### U1 — Dec 10 content catalog, organizers, date, fees and rules

- **Status:** COMPLETE
- **Date:** 2026-12-11
- **Branch:** `feat/official-review-dec10` (from U0 `1112179`)

#### Implemented

- **Model** (`src/domain/types.ts`): divisions `tech`, `creative`, `startup`,
  `debate`, `gaming` (legacy `business` accepted from URLs); six societies with
  `organizer` / `co-organizer` roles; verified-link shape with an accessible
  label; competition groups (Gaming Arena); DJ Night content; general rules;
  About and Invitation copy; competition sections that mirror the brief's
  template (overview, rules, submission, judging) with tables for scoring;
  `RIZQ Little Stars` and the community programme type removed.
- **Content** (`src/data/eventContent.ts`), migrated in full from the 10 Dec
  brief: confirmed date 16 Dec 2026 (no start time), official About and
  Invitation (F03/F06 wording overrides applied), GDGoC BULC as organizer and
  TEDx, OWASP, RIZQ, Debating Society and Canva as co-organizers with official
  names; TEDTalk credited to TEDx; full rules, submission and judging for all
  11 competitions (Cloud Quest Word document and MCQ form, Data Hackathon CSV
  and source, Vibe Coding AI tools and weights, CTF scope, Graphic Design AI
  ban and editable link, Launchpad criteria and registration requirements, MUN
  seven proceedings and awards, Chess, Tekken 7, EA Sports FC 25 and the PUBG
  scoring table); the Launchpad "Winning team opportunity" with its conditions;
  DJ Night copy and prices; ten general rules; the eight official FAQs plus
  payment-verification (sender details, no transaction ID) and refund policy
  (still unpublished). Old timings, lab names, pitch lengths, the CTF "25
  seats" rule and the 5-hour window copy were removed.
- **Fees and prizes:** unchanged amounts confirmed against the brief; per-card
  pool `getCompetitionPrizePool` = Rs 8,000 for every competition; stats add
  `divisionCount` (5) and count 6 societies; total Rs 88,000 (55,000 + 33,000).
- **Date** (`src/domain/eventDate.ts`): a confirmed date without a start time
  counts down to 00:00 PKT on the event day (`precision: 'day'`, labelled
  "Countdown to event day"), shows a neutral "It's event day" state during the
  day and "ended" afterwards, never a negative value. Supersedes D8.
- **Validation:** checks group references, social link https + label,
  general-rule tokens, and that a confirmed date has a calendar day.
- **Wording:** every visible "social ticket" label (public pages, wizard,
  admin, export header, conflict messages) now says DJ Night; internal
  identifiers (`social_only`, `socialAddOn`) are kept until U4 reworks
  registration intent so stored demo records stay readable.
- **Detail template:** sections the organizers did not supply are omitted (the
  overview keeps a placeholder); the duration fact is gone; the RIZQ context
  line is shown with the opportunity package; scoring tables render
  accessibly and fit at 320 px.
- README event description and token example updated.

#### Verification (2026-12-11)

| Check                                               | Result                                                                   |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| `npm run check` (format, lint, types, tests, build) | Pass — 25 files, 315 tests (301 → 315)                                   |
| `npx playwright test`                               | Pass — 33 tests, incl. axe A/AA and overflow at 320–1440 px on 21 routes |

New or rewritten tests: canonical content (six societies and roles, session
and Gaming Arena assignments, Rs 8,000 per competition, 55,000 / 33,000 split,
full-rule markers for every competition, official AI policies, ten general
rules, invitation overrides, a stale-content list), date (day countdown target
2026-12-15T19:00Z, event-day and ended boundaries in PKT, invalid calendar
fallback), category alias, validator rules, detail template omission and
placeholder, home countdown variants.

#### Old-content audit

Searched `src`, `e2e`, `index.html`, `README.md`, `docs` and `public` for the
30 Nov date, "Date to be announced", five societies / collaborators, Business,
Little Stars, social-ticket branding, old society names, "Gaming Arena:"
prefixes, seat counts, "register your seat", transaction ID and student ID.

- Fixed in U1: all content, visible labels, tests and README description.
- Remaining by design: internal identifiers and comments (`social_only`,
  `socialAddOn`, `SocialTicketStep`), synthetic instants in generic date tests,
  and the `unconfirmedLabel` fallback.
- Scheduled: public seat counts and sold-out labels (U2 home cards, U3 detail
  and listing, U4 wizard); "Speakers to be announced" (U3); transaction ID and
  outsider student ID in the wizard, admin, export and README (U4, U6); PUBG
  squad name and mandatory in-game IDs (U4); footer eligibility line (U2).

**Next checkpoint:** U2 — logos, home hero and stats, Startup and MUN features,
DJ Night banner; then stop for visual approval.

### U2 — Logos, home highlights, featured cards and DJ Night

- **Status:** APPROVED by the owner on 2026-12-11 — feature commit `0127860`,
  progress commit `19d177a`, CI run 48756085355 green
- **Date:** 2026-12-11

#### Implemented

- **Logos (F01):** the six supplied society marks and the university mark are
  in `public/assets/societies/` as WebP. Society marks are 480 × 480 squares on
  a tile of their own background colour (black for GDGoC and TEDx), drawn with
  `object-contain` at native proportions and explicit dimensions; no
  recolouring or regeneration. Debating Society was centre-cropped from
  712 × 710 to a square; OWASP was cut from the tall source along its circle
  (x 114–574, y 545–1004) with true transparency, so no checkerboard shows.
  The 200 × 200 university mark is never declared larger than its source and is
  shown small. `LogoAsset` (src, width, height, background) is validated
  (path under `/assets/`, positive size, hex background). Logos are cached for
  one hour, not as immutable hashed assets, so a replacement file shows up.
- **Hero (F02, F03):** "GDGoC BULC presents the first edition", date, venue,
  a visible "Countdown to event day", Register Now. The "Who: Students from
  all universities" fact is removed; the footer's eligibility line is replaced
  by a compact "Hosted at Bahria University Lahore Campus" with the university
  mark. Eligibility stays in the rules and FAQ.
- **Stats:** Rs 88,000 prize pool (focal), 11 Competitions, 5 Divisions,
  6 Societies; the "Open to all universities" statistic is removed.
- **About and Invitation:** official copy with the F03/F06 overrides, set as an
  editorial statement beside the invitation letter.
- **Divisions showcase (F05, F07, F08):** a bento of the five divisions with
  every competition linked, each row showing the society mark, entry, BULC /
  outsider fee with basis and the Rs 8,000 prize pool. Rows lay themselves out
  by their own width (container queries). Startup and Debate render Launchpad
  Live and MUN as large featured cards (`Competition.featured`: headline and
  points from the brief): entry, both fees, pool, register and details CTAs;
  Launchpad shows the winning-team opportunity with its availability,
  eligibility and review conditions; MUN shows Best Delegate Rs 5,000,
  Outstanding Delegate Rs 3,000, Honourable Mentions and DJ Night included.
- **DJ Night (F04):** full-width stage panel with original artwork (flat
  low-opacity beams, speaker-ring linework, an equalizer that stands still
  under reduced motion), the official copy and attendance line, "Buy DJ Night
  Ticket" (`/register?mode=social`) and "Explore DJ Night" (`/dj-night`), and a
  ticket-stub price panel separating included tickets (outsiders, MUN) from
  paid ones (BULC add-on Rs 500, DJ-only Rs 500 / Rs 1,000). Inclusions are
  derived from fee configuration. No DJ, time, room or setlist. A basic
  `/dj-night` page exists so the link works; U3 completes it.
- **Organizers strip:** GDGoC BULC first on an ink panel with its formats,
  five co-organizer tiles with full names, the host university shown apart.
- **Seats (F06):** home and competition cards and the detail page show no seat
  counts, meters or "sold out"; a capped or closed competition shows a neutral
  "Registration closed" and the message "Registration for this competition is
  closed." Capacity, holds and release logic are unchanged internally. The
  wizard's competition step and the admin dashboard still show seats (U4, U6).
- The old `SocialTicketHighlight` was removed; the "Free Entry" session pill no
  longer wraps on phones.

#### Verification (2026-12-11)

| Check                                               | Result                                                                   |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| `npx tsc -p tsconfig.app.json --noEmit`, `eslint`   | Clean                                                                    |
| `npm run check` (format, lint, types, tests, build) | Pass — 25 files, 322 tests (315 → 322)                                   |
| `npx playwright test`                               | Pass — 34 tests, incl. axe A/AA and overflow at 320–1440 px on 22 routes |
| Local preview screenshots, 1440 / 1024 / 390 / 320  | No horizontal overflow; logos load; contrast checked by axe              |

Tests: home hero and stats without the "Who" claim, About/Invitation overrides,
every division linked with eleven Rs 8,000 pools and no seat text, Launchpad
and MUN featured content and CTAs, DJ Night prices and both actions, organizer
hierarchy with seven logo images and dimensions, DJ Night page, logo content;
seat tests rewritten to assert the neutral closed state and that capacity is
still enforced and released. The axe helper now waits only for finite
animations, since the equalizer loops.

**Next checkpoint:** U3, after visual approval.

### U3 — DJ Night, organizers, fees, rules, sessions, FAQ and navigation

- **Status:** COMPLETE — feature commit `82ba7e6`
- **Date:** 2026-12-11
- Includes the owner's U2 visual refinements (home hero, About and
  Invitation, featured cards, logo prominence, DJ Night page).

#### Implemented

- **DJ Night page (F04, F10):** a dark evening-festival page in place of the
  basic pricing layout. Original stage artwork (truss, five fixtures with
  slowly sweeping beams, perspective floor, speaker stacks at the edges, sound
  waves, equalizer) in a controlled cyan / purple / magenta range; an outlined
  echo title; a decorative "Admit one" ticket. Prominent "Buy DJ Night Ticket"
  and "See ticket prices" actions; three ticket cards (DJ only BULC Rs 500,
  DJ only outsiders Rs 1,000, BULC add-on Rs 500) each with its own action; an
  "Already included" panel (outsiders with any paid competition, MUN
  delegates); three steps; questions; a closing call to action. All prices and
  inclusions come from the fee configuration (`getDjTicketRules`). No
  performers, DJ names, times or rooms. Beams and equalizer stop under reduced
  motion. The footer sits flush under the page, removing the light gap.
- **Organizers (F01, F09):** `/organizers` (with `/societies` redirecting)
  shows GDGoC BULC as organizer, the five co-organizers with logos at native
  proportions, the formats each runs (linked; sessions marked free) and a
  social-links slot that says "Social links coming soon" until verified links
  are supplied. Bahria University Lahore Campus is shown as host venue.
- **Fees & Prizes:** totals (Rs 88,000; Rs 55,000 to winners, Rs 33,000 to
  runners-up), a table by division from tablet width and stacked cards on
  phones, per-game and per-team notes, MUN award names and certificates,
  RIZQ mentorship, the DJ-only prices and the free sessions. Everything is
  derived from the catalog.
- **General Rules:** `/rules` with a contents list and numbered, anchored
  rules; each competition page links the first rules and the full page.
- **Sessions and FAQ & Contact:** editorial styling; speaker sections appear
  only for confirmed speakers; contact channels say "Coming soon"; a society
  social-links grid and links from the FAQ to DJ Night and the rules.
- **Navigation and footer:** Competitions, DJ Night, Sessions, Organizers,
  Fees & Prizes, Rules, FAQ & Contact; the footer lists the same pages and
  links societies to the Organizers page.
- **Home refinements:** the hero artwork bleeds to the viewport edge and fades
  into the hero, with the division tiles overlapping it; About and Invitation
  have a clear heading, a larger lead, an invitation card with a strong
  closing line and the six society logos; the Launchpad Live and MUN cards
  lead with a headline on the artwork, format tags, the key numbers and
  scannable benefit / award tiles (narrow cards stack the headline below the
  artwork); society logos are larger on the organizers strip and showcase.
- **Competitions listing:** results are grouped by division; Launchpad Live
  and MUN appear as featured cards.

#### Verification (2026-12-11)

| Check                                               | Result                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run check` (format, lint, types, tests, build) | Pass — 26 files, 339 tests (322 → 339)                                    |
| `npx playwright test`                               | Pass — 36 tests, incl. axe A/AA and overflow at 320–1440 px on new routes |
| Local preview screenshots, 1440 / 1024 / 390 / 320  | No horizontal overflow on any page; issues found were fixed (below)       |

Fixed during visual review: speaker cabinets and sound waves behind the DJ
hero text, low-contrast text on the white ticket, the featured headline
colliding with the artwork on phones, and step numbers below AA contrast
(caught by axe).

Tests: DJ Night ticket order, buy links, inclusion rules and no time or room
wording; `/social` and `/societies` redirects; organizer hierarchy, links and
social placeholders; fees and prize split; rules anchors and the link from
competition pages; navigation order; sessions without TBA text; featured tags
and awards; competitions grouped by division.

**Next checkpoint:** U4 — registration intent and tier, DJ-only flow, CNIC for
outsiders, pitch deck and visuals, sender account details.

### U4 — Registration intent and tier, DJ-only, CNIC, pitch deck, sender details

- **Status:** COMPLETE — feature commit `f7b9ceb`
- **Date:** 2026-12-11

#### Implemented

- **Intent and tier (F04):** the first step asks two separate questions, "What
  are you registering for?" (a competition, or a DJ Night ticket only) and
  "Where do you study?" (BULC or another university). Stored values are
  unchanged (`competition` / `social_only`, `bulc` / `outsider`), so saved
  records stay valid. A competition entry is the default; a competition chosen
  on its page is preselected. `/register?mode=dj-night` opens a DJ Night
  ticket (the DJ Night page links there); `?mode=social` still works.
- **DJ Night only:** skips the competition and add-on steps (shown as "Not
  needed"); asks name, email, WhatsApp and the tier check only — the BULC
  enrollment number, or an outsider's CNIC with university optional. No
  department, semester or competition fields are asked or submitted.
- **CNIC (F13):** outsiders, and outsider teammates, give a CNIC number instead
  of a student ID upload. 13 digits or `12345-1234567-1` are accepted (spaces
  and paste allowed), stored as digits and shown masked (`•••••-••••567-1`) in
  review. It is a format check, not identity verification; no card image is
  requested. The same CNIC cannot appear twice in one team. In the demo only
  synthetic CNICs starting with `00000` are accepted (no real CNIC starts with
  0), the sample button fills one, and the field says never to enter a real
  number.
- **Launchpad Live:** team name, 1–4 members, required startup description
  (problem, solution, beneficiaries, impact), required pitch deck (PDF, PPT or
  PPTX, up to 10 MB, checked by extension and type), optional prototype link
  (http/https) and up to three optional product visuals (JPEG, PNG, WebP, 5 MB
  each). Startup name is now optional. Limits live in
  `registration.uploads` and are validated with the content. The demo keeps
  file names, sizes and types only.
- **PUBG Mobile:** squads are identified by the captain's name, so the squad
  name is gone; in-game names are optional; four players with names, phones
  and universities are still required.
- **Sender account details (F12):** the transaction ID is replaced by the
  paying account's holder name, bank or wallet, and last four digits only, with
  a reminder never to share passwords, PINs, OTPs or card numbers. Records
  made before the change keep their transaction ID and show it as legacy.
- **Seats (F06):** the wizard no longer shows seats left; a closed competition
  shows a neutral "Registration closed" badge and cannot be chosen.
- **Admin review and export:** CNICs and paying accounts are masked; the
  export never includes CNICs, screenshots or files and shows "Paid from"
  (bank or wallet, masked digits, holder). README export table updated.

#### Verification (2026-12-11)

| Check                                               | Result                                                                      |
| --------------------------------------------------- | --------------------------------------------------------------------------- |
| `npm run check` (format, lint, types, tests, build) | Pass — 26 files, 362 tests (339 → 362)                                      |
| `npx playwright test`                               | Pass — 36 tests, incl. axe on wizard error states with CNIC and pitch       |
| Local wizard screenshots, 1280 / 390                | No overflow; focused invalid field stays below the sticky header (measured) |

Fixed during review: file buttons whose visible text did not match their
accessible name (axe), and the sample button silently filling teammate rows
on a later step (now limited to the visible form).

**Next checkpoint:** U5 — discount coupon domain, fee summary apply/remove,
service adapters.

### U5 — Discount coupons in registration

- **Status:** COMPLETE — feature commit `f23d2bb`, docs `ec5f1d5`; pushed; CI run
  48772369550 green on both jobs
- **Date:** 2026-12-11

#### Implemented

- **Coupon model (F11):** a code (3–24 letters, digits or hyphens, case
  insensitive), a fixed amount in whole PKR or a whole percentage (1–100),
  eligible formats (all, chosen competitions, or DJ-only tickets), eligible
  tiers, which part of the fee it discounts (competition, DJ Night ticket or
  both), optional start and end times, an optional usage limit, enabled and
  archived flags and an internal note (`src/domain/registration/coupons.ts`).
- **Pricing:** the discount is computed once from the base quote, rounded
  half up to whole rupees, never more than the eligible part, so a total can
  never go negative. It appears as its own line ("Discount code X (10%)",
  shown as −Rs 30) under a "Subtotal before discount" row. Included DJ tickets
  are worth Rs 0 and cannot be discounted.
- **Fee summary:** an optional "Discount code" field with Apply (Enter also
  applies) and Remove; errors appear under the field. One code per
  registration.
- **No stale quotes:** a code is tied to the exact selection it was priced
  for. If the competition, tier, add-on, team or fee configuration changes,
  the summary re-checks it before showing a total (Continue waits); a code
  that no longer applies is removed with a message saying why.
- **Server re-validation:** the mock service prices the code again at
  submission. If it stopped applying, nothing is saved and the wizard returns
  to the summary with the code removed. The acknowledged total must match the
  discounted quote. The record stores the full fee snapshot, discount terms
  included, which later coupon edits do not change.
- **Usage:** counted from registrations: pending and confirmed hold a use, a
  rejected registration releases it.
- **Zero payable:** a code that leaves nothing to pay is blocked with an
  explanation (`registration.allowZeroPayable` is `false` until the organizers
  decide, open question V4).
- **No invented codes:** the store starts with no coupons. Six synthetic
  `DEMO-` codes (fixed, percentage, competition-only, 100 %, expired,
  disabled) are added only by the "Add synthetic test coupons" demo control.

#### Verification (2026-12-11)

| Check                                               | Result                                                                       |
| --------------------------------------------------- | ---------------------------------------------------------------------------- |
| `npm run check` (format, lint, types, tests, build) | Pass — 27 files, 399 tests (362 → 399)                                       |
| `npx playwright test`                               | Pass — 37 tests, incl. a coupon scenario with axe on error, applied and Rs 0 |
| Local fee summary screenshots, 1280 / 390 / 320     | No overflow; amounts no longer wrap ("Rs / 800"); code chip keeps its hyphen |

Spec examples covered by tests: Rs 100 fixed on Rs 800 → Rs 700; 10 % on
Rs 1,000 → Rs 900; 10 % on the competition part of Rs 300 + Rs 500 → Rs 770;
an invalid code leaves the total unchanged.

Fixed during review: amounts in the fee table wrapped on narrow screens, the
applied-code message split into columns at 320 px, and the Apply button sat
2 px below the field.

**Next checkpoint:** U6 — admin coupon management, revised registration
review, DJ Night filter and exports.

### U6 — Admin coupons, revised registration review, DJ Night filter and exports

- **Status:** COMPLETE — feature commit `e81ffc4`, docs `e4caa31`; pushed; CI run
  48845820060 green on both jobs
- **Date:** 2026-12-11

#### Implemented

- **Discount codes page (F11):** `/admin/coupons`, in the admin navigation.
  Lists every code with its discount in one sentence ("10% off the competition
  fee for BULC students on CTF; up to 5 uses."), validity in PKT, uses (pending
  and confirmed, with confirmed count and discount given) and a status (Active,
  Scheduled, Expired, Limit reached, Disabled, Archived). Search by code or
  note; filter by status; archived codes are hidden unless asked for.
- **Create and edit:** code, fixed or percentage, value, which fee part,
  formats (all, or chosen competitions and DJ-only tickets), participant
  types, start and end (PKT), usage limit, enabled and an internal note. A
  live "What this code does" preview, field errors with focus on the first
  one, and validation in the service (unique code, bounds, dates, scopes).
  The code cannot change after creation, and a usage limit cannot drop below
  current uses. Each change is recorded (created, edited, enabled, disabled,
  archived; who and when) and shown as the code's history.
- **Disable and archive:** disabling asks for confirmation and explains that
  saved registrations keep their discount; archiving replaces deletion, so
  redeemed codes and their history stay, and archived codes are frozen.
- **Registrations list:** a DJ Night ticket filter (has a ticket / no
  ticket), a DJ Night column (Included, Add-on, Standalone ticket, No), the
  discount code and amount under the fee, and search by exact discount code.
- **Review page:** DJ Night ticket status, and the discount code with the
  terms it was applied on next to the fee snapshot. The rejection hint now
  refers to the sender account instead of a transaction ID.
- **Exports:** a DJ Night guest list (everyone whose fee includes or buys a
  ticket) beside the existing DJ-only and per-competition exports; new
  Registration type, Subtotal, Discount code and Discount columns. CNICs,
  screenshots and files are still never exported; records without a discount
  export a blank code and 0. README export table and a discount code section
  updated.
- **Seats (F06):** capacity remains an organizer-only tool; the dashboard card
  now says the public site shows no seat numbers.

#### Verification (2026-12-11)

| Check                                               | Result                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run check` (format, lint, types, tests, build) | Pass — 27 files, 419 tests (399 → 419)                                    |
| `npx playwright test`                               | Pass — 38 tests, incl. axe on the coupon list, form errors and the dialog |
| Local admin screenshots, 1280 / 390                 | No page overflow; wide tables scroll inside their card; code cells nowrap |

Fixed during review: an empty coupon form skipped the summary message and the
code error, admin tabs could be cut off on phones (now scroll), and long codes
broke at their hyphen.

**Next checkpoint:** U7 — integration, regression, accessibility and privacy
review.

### U7 — Integration, regression, accessibility and privacy review

- **Status:** COMPLETE — commit `4c1f7b5`, docs `fa19f87`; pushed; CI run
  48847834829 green on both jobs
- **Date:** 2026-12-11

#### Checked against the acceptance checklist (specification section 8)

| Area                                              | How it was verified                                                                                                        | Result |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------ |
| Date before, on and after 16 Dec; no start time   | `eventDate.test.ts`, `publicPages.test.tsx` (countdown to event day, event-day and ended states)                           | Pass   |
| No seat counts, "Who:", "register your seat", TBA | New `e2e/release.spec.ts` scans the text of all public pages and 11 competition pages                                      | Pass   |
| 16 Dec, Rs 88,000, six organizers                 | `release.spec.ts` key facts                                                                                                | Pass   |
| Links                                             | `release.spec.ts` follows every internal link from the public pages; none 404, none `#` or empty                           | Pass   |
| Direct loads and legacy paths                     | `/competitions/launchpad-live`, `/social`, `/societies`, `?category=business` load directly (Vercel rewrite in place)      | Pass   |
| 11 preselection paths and the DJ-only path        | `release.spec.ts` clicks each competition's register link and the DJ Night ticket link                                     | Pass   |
| Widths 1440, 1024, 768, 390, 375, 320             | `responsive.spec.ts` (390 added): one H1 and no horizontal overflow on every route                                         | Pass   |
| Accessibility                                     | axe (WCAG 2.1 A/AA) on public pages, wizard error and coupon states, admin screens, coupon form and dialog; keyboard tests | Pass   |
| Registration, coupons, admin                      | Unit and component suites (419 tests) and the Playwright scenarios from U4–U6                                              | Pass   |
| Organizer screens and codes not public            | `/admin`, `/admin/coupons`, `/admin/settings` redirect to sign-in and show no codes                                        | Pass   |

#### Privacy and repository review

- No private tool files, specification files, secrets or environment files are
  tracked. All 13 commits on the branch use the owner's identity with no
  co-author or tool trailers.
- No Firebase SDK or configuration: "Firebase" appears only in comments and
  the sign-in page copy about Phase 2.
- No logging of form data (`console.log` / `info` / `debug` absent from `src`).
- CNICs in fixtures and tests are synthetic. Test values that used a real
  district prefix (`35202-…`) now use an unissued `9…` prefix; the demo
  accepts only `00000-…`. The UI format hint `12345-1234567-1` is a pattern,
  not a person's number. All emails are on `example.com`.
- CNICs, payment screenshots and uploaded files are never exported; CNICs and
  paying accounts are masked on screen.
- The synthetic `DEMO-` coupon definitions ship in the client bundle because
  the Phase 1 demo runs entirely in the browser. They are clearly synthetic
  and inactive until the demo control adds them; real codes must live on the
  server in Phase 2.

#### Verification (2026-12-11)

| Check                                               | Result                                   |
| --------------------------------------------------- | ---------------------------------------- |
| `npm run check` (format, lint, types, tests, build) | Pass — 27 files, 419 tests               |
| `npx playwright test`                               | Pass — 46 tests (38 → 46: release + 390) |

No blockers found for the preview. Release blockers that need organizer
input are listed in U8.

**Next checkpoint:** U8 — preview, changelog and organizer decision checklist
(stop for approval).

### U8 — Preview, changelog and organizer checklist

- **Status:** COMPLETE — awaiting owner approval. Not merged into `main`; not
  deployed to production.
- **Date:** 2026-12-11
- **Handoff:** [docs/OFFICIAL_REVISION_HANDOFF.md](docs/OFFICIAL_REVISION_HANDOFF.md)
  — F01–F13 status, other brief changes, changed routes and files, final
  test results, open organizer decisions (V1–V11) and the gates before real
  registrations.
- **Preview:** Vercel reports a successful branch build for `fa19f87` at
  `bulcathon-git-feat-official-review-dec10-usama-e397.vercel.app`, which is
  behind Vercel login and was not opened here. All checks ran on a local
  production build.
- **Stop:** the revision waits for the owner's review of the preview and
  approval before any merge into `main`.

### U9 — Legal pages and Google ownership verification

- **Status:** COMPLETE — awaiting owner approval. Commits `3f9aa01`
  (verification file), `02d6c0e` (pages), `46e2782` (tests); pushed;
  CI run 48883031655 green on both jobs. Not merged into `main`; not deployed.
- **Date:** 2026-12-12
- **Request:** the owner acknowledged U1–U8 and asked for this checkpoint
  before merging. Google OAuth branding verification reported that ownership of
  `bulcathon.vercel.app` was not verified and that the FAQ is not a privacy
  policy. The owner has set up the Phase 2 services (Firebase Spark with
  Firestore and Email/Password Authentication, Google Drive API with an OAuth
  client and refresh token, 12 Vercel environment variables). Phase 2 itself
  was not started.

#### U9.1 — Google ownership verification

- `public/google70049ef99562599d.html` (53 bytes, no trailing newline) is
  committed unchanged; a `.gitattributes` rule (`-text`) protects its bytes.
- Vite copies it to `dist/` unchanged (`cmp` identical). `vite preview`
  returns `200 text/html` with the exact bytes. Vercel serves existing files
  before the `/(.*) → /index.html` rewrite, so no `vercel.json` change is
  needed; a test keeps the rewrites, redirects and `cleanUrls` as they are.
- Verification URL once `main` is deployed:
  <https://bulcathon.vercel.app/google70049ef99562599d.html>.

#### U9.2–U9.4 — Privacy Policy, Terms & Conditions, footer

- `/privacy` and `/terms`: public, code-split (`legalContent` chunk 24 kB),
  rules-page layout with numbered sections, a contents list and a ~70
  character measure. Sections are labelled "Applies now" or "When
  registration opens" (V47).
- The privacy policy covers participant and contact details, enrollment
  numbers, CNICs, sender details, payment screenshots, purposes, Firebase
  Authentication, Firestore, Google Drive API, Vercel, the `drive.file`
  scope, how Google data is accessed, used, stored and shared, restricted
  access, security, retention and deletion, Limited Use and contact.
- The terms cover registration, responsibilities, competition rules, payment
  verification, confirmation, discount codes, DJ Night tickets, conduct,
  cancellations and refunds. Fees come from the fee configuration.
- Nothing is invented: 16 open decisions (L1–L16, in `DECISIONS.md`) are shown
  as "To be confirmed by the organizers"; both documents are drafts and
  cannot be marked approved while any remain (V46).
- Footer bottom bar: Privacy Policy and Terms & Conditions links on every
  public page (V48).

#### U9.5 — Testing and security

| Check                                                        | Result                                                        |
| ------------------------------------------------------------ | ------------------------------------------------------------- |
| `npm run check` (format, lint, types, tests, build)          | Pass — 31 files, 446 tests (+27)                              |
| `npx playwright test`                                        | Pass — 57 tests (+11: verification file, legal pages, axe ×2) |
| Verification file in `dist/` and from `vite preview`         | Identical bytes, HTTP 200                                     |
| Build with fake values for 12 typical backend variable names | None found in `dist/`                                         |
| Credential pattern scan of the branch diff and tracked files | None found                                                    |
| Legal pages at 320, 390 and 1440 px                          | No horizontal overflow; screenshots checked                   |

- New tests: `src/domain/legal.test.ts`, `src/data/legalContent.test.ts`,
  `src/pages/legalPages.test.tsx`, `src/app/productionSafety.test.ts`,
  `e2e/legal.spec.ts`; the legal routes joined the axe, responsive and release
  route lists.
- Production safety (V49): browser code reads only `import.meta.env.DEV`; no
  Firebase or Google client is installed; there is no `api/` folder; the app
  always uses the mock services and live registration is off. The demo banner
  and demo-only registration are unchanged.
- The index chunk warning (> 500 kB) predates U9 (586.87 kB in CI run
  48848698211; 587.9 kB now).

- **Stop:** waits for the owner's decisions on L1–L16 and approval before any
  merge into `main` or deployment.

## Phase 2 log (production backend)

### Plan — architecture, schema, APIs, security and limits

- **Status:** COMPLETE — awaiting owner approval before any implementation.
- **Date:** 2026-12-12
- **Branch:** `feat/phase2-backend` from `de0957d` (U9).
- **Authorization:** the owner approved U9 technically and authorized Phase 2
  development with synthetic data and isolated test resources. Not authorized:
  real registrations, deploying the production backend, merging into `main`,
  or approving the legal pages.
- **Plan:** [docs/PHASE2_PLAN.md](docs/PHASE2_PLAN.md) — review of the current
  code, architecture, Firestore schema, API contracts, registration
  transaction, Drive storage, security model, additional environment
  variables, platform limits, checkpoints P0–P7 with acceptance criteria and
  effort, testing and preview strategy, blockers B1–B12.
- **Decisions:** proposed engineering decisions P-01 to P-12 and blockers
  B1–B12 in `DECISIONS.md`.
- **Review notes:** the service contracts and pure domain modules can be
  reused on the server unchanged; the mock services already mirror the
  required server checks. The main technical risk is bundling the shared
  TypeScript for Vercel functions (P0 spike). The GitHub repository is
  public, so no configuration values or organizer account details are
  recorded in it.
- **Local tooling:** Java 24 and Firebase CLI 15.3.1 are available for the
  emulator suite; the Vercel CLI is not installed and is not needed, because
  the handlers run in a local dev server.
- **Stop:** implementation waits for the owner's approval of the plan.

### MVP implementation (urgent launch override)

- **Date:** 2026-12-12. **Branch:** `feat/phase2-backend` (U10 merged in).
- **Server:** `server/` → `api/index.js`. Public: `GET /api/public/config`,
  `POST /api/registrations` (multipart, 4 MB screenshot, signature check,
  idempotency key), `POST /api/registrations/check`. Admin (Firebase ID token,
  `ADMIN_UID`, revocation checked): session, health, registrations list,
  verify, screenshot stream, settings with per-competition PKT deadlines (D13).
- **Browser:** `src/services/live/` behind `VITE_DATA_MODE=live`; Firebase Auth
  loads only on the organizer pages; the demo build is unchanged.
- **Tests:** `npm run check` (461 unit tests) and 57 Playwright tests pass;
  `npm run test:server` runs 25 server tests, 13 of them against the
  Firestore and Auth emulators with a fake Drive (live gate, concurrency on caps
  and transaction IDs, retries, fake images, upload failure, rate limit, admin
  authorization, settings, cross-origin refusal). A live-mode build with
  sentinel values for every server variable contained none of them.
- **Not done:** coupons (P1), Launchpad Live deck upload, free sessions (not
  defined), production credential check (needs the deployed site).
- **Runbook:** [docs/LAUNCH.md](docs/LAUNCH.md).
