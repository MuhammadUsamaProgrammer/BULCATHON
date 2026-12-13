# BULCATHON 2026

**THINK. BUILD. LEAD.**

Website for BULCATHON 2026, the first edition of a one-day inter-university
festival of tech, ideas, debate and gaming at Bahria University Lahore Campus on
16 December 2026. Organized by Google Developer Groups on Campus BULC with
TEDx Bahria University, OWASP BULC Chapter, RIZQ BULC Chapter, the Debating
Society and Canva Student Community BULC.

The site covers the public event pages, participant registration and organizer
administration.

## Project status

- **Phase 1 (complete, merged into `main`):** complete frontend with mock data
  and demo workflows. No backend, database, payment or email integration.
  See the [Phase 1 QA report](docs/PHASE1_QA_REPORT.md).
- **Official revision (awaiting approval, branch `feat/official-review-dec10`):**
  the organizers' 10 December review and updated brief, plus the Privacy
  Policy, Terms & Conditions and Google site verification (U9). See the
  [handoff](docs/OFFICIAL_REVISION_HANDOFF.md).
- **Phase 2 (not started):** Firebase backend integration, once the owner
  authorizes it.

See [BUILD_PROGRESS.md](BUILD_PROGRESS.md) for step-by-step status and
[DECISIONS.md](DECISIONS.md) for decisions and open questions.

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Getting started

```bash
npm ci          # install exact dependency versions from package-lock.json
npm run dev     # start the development server at http://localhost:5173
```

## Scripts

| Command                    | Purpose                                                                       |
| -------------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`              | Development server with hot reload                                            |
| `npm run build`            | Type-check and create a production build in `dist/`                           |
| `npm run preview`          | Serve the production build locally                                            |
| `npm run lint`             | ESLint (zero warnings allowed)                                                |
| `npm run typecheck`        | TypeScript project check                                                      |
| `npm run format`           | Format files with Prettier                                                    |
| `npm run format:check`     | Verify formatting                                                             |
| `npm test`                 | Run unit and component tests once                                             |
| `npm run test:watch`       | Run tests in watch mode                                                       |
| `npm run validate:content` | Validate the canonical event content dataset                                  |
| `npm run check`            | Formatting, lint, type-check, tests and build in one go                       |
| `npm run test:e2e`         | End-to-end, accessibility (axe) and responsive checks on the production build |

Continuous integration (`.github/workflows/ci.yml`) runs the same checks on
pushes to `main` and `phase/**` branches and on pull requests to `main`.

## Technology

| Area      | Choice                                                                        |
| --------- | ----------------------------------------------------------------------------- |
| Framework | React 19, TypeScript 6 (strict), Vite 8                                       |
| Routing   | React Router 8 (data router, code-split admin routes)                         |
| Styling   | Tailwind CSS 4 with shared design tokens in `src/styles`                      |
| Icons     | Lucide                                                                        |
| Fonts     | Bricolage Grotesque (display) and Inter (text), self-hosted via Fontsource    |
| Testing   | Vitest, Testing Library, jsdom; Playwright and axe-core for end-to-end checks |
| Quality   | ESLint 9 (typescript-eslint, React Hooks, jsx-a11y), Prettier                 |

## Project structure

```text
public/assets/brand/      Supplied event banner and derived web images
src/
  app/                    App root, routes, providers, error boundaries
  components/
    layout/               Header, footer, page shells, admin shell
    ui/                   Buttons, badges, cards, notices, feedback states
  data/eventContent.ts    Canonical event content — the single source of facts
  domain/                 Types and pure business logic (content, dates, money,
                          capacity, validation)
  services/
    contracts/            Service interfaces and typed results
    mock/                 Phase 1 in-memory implementations (no network)
  hooks/                  React hooks for services and content
  pages/                  Route pages (public and admin)
  styles/                 Design tokens and global styles
  tests/                  Test setup and helpers
```

## Editing event content

All event facts — competitions, fees, prizes, societies, sessions, FAQs,
registration settings and clash groups — live in `src/data/eventContent.ts`.
Pages, fee calculations and admin screens read from it, so a change there
updates every page.

- Unknown facts stay `null` or `confirmed: false`; the site then shows
  "Date to be announced", "Details coming soon" or "coming soon" states.
- FAQ answers may use `{{tokens}}` (for example `{{dj.bulcAddOn}}`) so
  prices are never duplicated as text.
- Run `npm run validate:content` after editing. Validation catches duplicate
  IDs, broken society references, impossible fees, invalid team sizes, bad
  timestamps and unknown FAQ tokens.

## Deploying a test build to Vercel

The repository is ready for Vercel (`vercel.json`). The deployed site is the
Phase 1 demo: no backend, real registration or payments.

1. Sign in at vercel.com with GitHub and choose **Add New → Project**.
2. Import `MuhammadUsamaProgrammer/BULCATHON`. Vercel detects Vite and uses the
   settings in `vercel.json` (install `npm ci`, build `npm run build`, output
   `dist`). No environment variables are needed. Backend variables added on
   Vercel for Phase 2 are not read by the current build (a test enforces it).
3. Deploy. Vercel builds the production branch as the main link and other pushed
   branches as previews.

What `vercel.json` sets up:

- Every path serves the app, so deep links such as `/competitions/ctf` work on
  refresh and when shared. Files that exist are served first, so the Google
  Search Console file `public/google70049ef99562599d.html` is returned as-is
  from the site root. Keep it after verification.
- Security headers, including a Content-Security-Policy that allows only the
  site's own scripts, styles, fonts and images.
- `X-Robots-Tag: noindex, nofollow`, so the test build stays out of search
  results. Remove it for the real launch.
- Year-long caching for content-hashed files in `/assets`; brand images
  revalidate hourly.

Link previews (WhatsApp, LinkedIn) use absolute image URLs built from Vercel's
production domain; set `VITE_SITE_URL` to override it, for example for a custom
domain. While live registration is disabled, every public page shows a
"Preview build" banner telling visitors not to enter real details.

## Demo walkthrough

1. Open a competition (for example `/competitions/ctf`) and choose
   **Register for this competition**.
2. Pick a participant type and type made-up details (a CNIC for students
   from another university must start with `00000`), continue through the
   steps, then on the payment step enter a made-up sender name and transaction
   ID and choose any non-sensitive image.
3. On the confirmation screen, choose **Open the organizer demo** and
   **Continue as demo organizer**.
4. Find the registration on the dashboard, open it, and approve or reject the
   payment. Seat counts and clash checks update across the site immediately.
5. Under **Settings**, close a competition, change the deadline or adjust caps;
   the public pages and registration form follow the new settings.

The **Demo scenarios** panel on the registration page sets up edge cases
(CTF last seat or sold out, a clash, closed registration, deadline passed, a
failed submission, a fee change). **Reset demo data** restores the initial
synthetic state.

Demo data lives in memory: reloading the page or typing a URL resets it, so use
the in-app links to move between the public site and the organizer demo.

## Organizer CSV exports

Exports are per competition, or cover all registrations, DJ Night tickets bought
on their own, or the DJ Night guest list (everyone whose fee includes or buys a
DJ Night ticket). They are UTF-8 with a byte-order mark so Excel shows Urdu
and other scripts correctly.
Values that a spreadsheet could treat as a formula (starting with `=`, `+`, `-`,
`@`) are prefixed with an apostrophe.

| Column                                                                                                             | Included for                           |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| Registration ID, Status, Submitted (PKT), Affiliation                                                              | All                                    |
| Full name (Captain name for teams), Email, WhatsApp, University, Department / program, Semester, Enrollment number | All                                    |
| Registration type, Competition                                                                                     | All registrations and DJ Night exports |
| Team name                                                                                                          | Launchpad Live                         |
| Team size, Other members (name, WhatsApp, university)                                                              | Launchpad Live, PUBG Mobile            |
| Captain in-game ID, Member in-game IDs                                                                             | PUBG Mobile                            |
| Member emails, Startup / idea, Description, Prototype link, Pitch deck file, Product visuals (file names only)     | Launchpad Live                         |
| In-game handle                                                                                                     | Chess, Tekken, FIFA                    |
| Prior MUN experience, Portfolio preference                                                                         | MUN                                    |
| DJ Night ticket, Subtotal (PKR), Discount code, Discount (PKR), Amount (PKR)                                       | All                                    |
| Paid from (bank or wallet, last 4 digits masked, account holder)                                                   | All                                    |

Payment screenshots, pitch files and CNIC numbers are never exported. Legacy
records made before the sender-details change show their transaction ID in
"Paid from". Registrations without a discount show an empty code and a
discount of 0.

## Discount codes

Organizers manage codes at `/admin/coupons`: create, edit, disable (with a
confirmation) and archive. Codes are never deleted, so redeemed codes stay in
history, and each code keeps an audit trail of who changed it and when. A
registration stores the discount it was given; later edits to the code do not
change it. No code exists until an organizer creates one; the demo can add
synthetic `DEMO-` codes for testing.

## Demo data and privacy

Phase 1 uses synthetic data only. The registration and admin screens are
clearly labelled demos: do not enter real personal or payment information.
No data is sent to any server, selected images never leave the browser, and the
organizer sign-in is a demo session, not authentication.

The public Privacy Policy (`/privacy`) and Terms & Conditions (`/terms`) describe both this preview and the planned
production setup. Their text lives in `src/data/legalContent.ts`. Both are
drafts: points the organizers have not decided (L1–L16 in `DECISIONS.md`) show
as "To be confirmed by the organizers", and a document cannot be marked
approved while any remain.
