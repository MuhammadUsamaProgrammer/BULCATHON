# BULCATHON 2026

**THINK. BUILD. LEAD.**

Website for BULCATHON 2026, a one-day university technology festival at
Bahria University Lahore Campus, organized by Google Developer Group on Campus
BULC with Debates Society BULC, RIZQ BULC Chapter, OWASP BULC Chapter and Canva
Student Chapter BULC.

The site covers the public event pages, participant registration and organizer
administration.

## Project status

- **Phase 1 (in progress):** complete frontend with mock data and demo workflows.
  No backend, database, payment or email integration.
- **Phase 2 (not started):** Firebase backend integration, after Phase 1 approval.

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

| Command                    | Purpose                                                 |
| -------------------------- | ------------------------------------------------------- |
| `npm run dev`              | Development server with hot reload                      |
| `npm run build`            | Type-check and create a production build in `dist/`     |
| `npm run preview`          | Serve the production build locally                      |
| `npm run lint`             | ESLint (zero warnings allowed)                          |
| `npm run typecheck`        | TypeScript project check                                |
| `npm run format`           | Format files with Prettier                              |
| `npm run format:check`     | Verify formatting                                       |
| `npm test`                 | Run unit and component tests once                       |
| `npm run test:watch`       | Run tests in watch mode                                 |
| `npm run validate:content` | Validate the canonical event content dataset            |
| `npm run check`            | Formatting, lint, type-check, tests and build in one go |

Continuous integration (`.github/workflows/ci.yml`) runs the same checks on
pushes to `main` and `phase/**` branches and on pull requests to `main`.

## Technology

| Area      | Choice                                                        |
| --------- | ------------------------------------------------------------- |
| Framework | React 19, TypeScript 6 (strict), Vite 8                       |
| Routing   | React Router 8 (data router, code-split admin routes)         |
| Styling   | Tailwind CSS 4 with shared design tokens in `src/styles`      |
| Icons     | Lucide                                                        |
| Fonts     | Space Grotesk and Inter, self-hosted via Fontsource           |
| Testing   | Vitest, Testing Library, jsdom                                |
| Quality   | ESLint 9 (typescript-eslint, React Hooks, jsx-a11y), Prettier |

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
- FAQ answers may use `{{tokens}}` (for example `{{social.bulcAddOn}}`) so
  prices are never duplicated as text.
- Run `npm run validate:content` after editing. Validation catches duplicate
  IDs, broken society references, impossible fees, invalid team sizes, bad
  timestamps and unknown FAQ tokens.

## Demo data and privacy

Phase 1 uses synthetic data only. The registration and admin screens are
clearly labelled demos: do not enter real personal or payment information.
No data is sent to any server.
