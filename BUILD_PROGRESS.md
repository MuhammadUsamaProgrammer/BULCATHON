# BULCATHON 2026 Website — Build Progress

Status values: `NOT STARTED` · `IN PROGRESS` · `COMPLETE` · `BLOCKED`

Each step is completed, tested, committed and pushed before the next one starts.
Phase 2 begins only after explicit owner approval of Phase 1.

## Summary

| Step | Title                                                              | Status      |
| ---- | ------------------------------------------------------------------ | ----------- |
| 1.1  | Repository setup and architecture                                  | COMPLETE    |
| 1.2  | Public website and design system                                   | IN PROGRESS |
| 1.3  | Registration domain logic and wizard                               | NOT STARTED |
| 1.4  | Admin frontend and demo integration                                | NOT STARTED |
| 1.5  | Phase 1 quality assurance and handover (STOP for approval)         | NOT STARTED |
| 2.1  | Confirm production decisions and set up development infrastructure | NOT STARTED |
| 2.2  | Firestore schema, event content and repositories                   | NOT STARTED |
| 2.3  | Authentication, authorization and upload security                  | NOT STARTED |
| 2.4  | Transactional registration and real payment evidence workflow      | NOT STARTED |
| 2.5  | Real admin operations and content management                       | NOT STARTED |
| 2.6  | Notification delivery, reliability and operational readiness       | NOT STARTED |
| 2.7  | Integration QA, staging and production launch gate                 | NOT STARTED |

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

- **Status:** IN PROGRESS
- **Started:** 2026-12-01
- **Branch:** `phase/1-frontend` (from checkpoint `d4fec29`)
