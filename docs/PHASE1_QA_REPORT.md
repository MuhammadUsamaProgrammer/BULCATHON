# BULCATHON 2026 Website — Phase 1 QA Report

**Date:** 1 December 2026 · **Branch:** `phase/1-frontend` · **Scope:** complete frontend
with mock data and demo workflows. Firebase has not been integrated.

## 1. Summary

Phase 1 delivers the public website, the seven-step registration wizard and the
organizer demo, all running on synthetic data in the browser. Every requirement
in Steps 1.1–1.4 was implemented and verified with automated unit, component,
end-to-end and accessibility tests, plus manual review of screenshots at five
screen widths.

| Area                                            | Result                                                                                |
| ----------------------------------------------- | ------------------------------------------------------------------------------------- |
| Unit and component tests (Vitest)               | 299 passed, 25 files                                                                  |
| End-to-end tests (Playwright, production build) | 33 passed                                                                             |
| Automated accessibility (axe, WCAG 2.1 A/AA)    | 0 violations on 9 public routes, wizard steps with errors, admin screens and dialogs  |
| Responsive layout                               | No horizontal overflow, one H1 per page, 21 routes × 320 / 375 / 768 / 1024 / 1440 px |
| Lint, type-check, formatting, production build  | All pass                                                                              |
| GitHub Actions CI                               | Both jobs pass (verification; end-to-end)                                             |

## 2. How to run it

```bash
npm ci
npm run dev          # http://localhost:5173
npm run check        # formatting, lint, types, unit tests, build
npm run test:e2e     # end-to-end, accessibility and responsive checks (uses installed Chrome)
```

A guided demo walkthrough is in the README ("Demo walkthrough").

## 3. End-to-end walkthrough (verified)

Home → Explore Competitions → Tech filter (4 results) → Capture the Flag
(23 of 25 seats, demo count) → Register for this competition (CTF preselected,
affiliation still asked) → BULC student with social add-on (Rs 300 + Rs 500 =
Rs 800) → mock payment (synthetic transaction ID and image) → receipt with
`DEMO-BULC-…` ID and **Pending verification** → Open the organizer demo →
demo sign-in → find by ID → approve in a confirmation dialog → status
**Confirmed** → CTF shows 22 of 25 seats on the public page. No console errors.

## 4. Scenario coverage

| Scenario                                                                                          | Verified by                 | Result |
| ------------------------------------------------------------------------------------------------- | --------------------------- | ------ |
| Standalone social ticket (outsider, Rs 1,000; competition step skipped)                           | E2E, component              | Pass   |
| Launchpad Live team of 1 (BULC, Rs 1,000) and team of 4 (outsider, Rs 2,500 with coverage notice) | E2E                         | Pass   |
| Launchpad sizes 0 / 5 rejected; PUBG sizes 3 / 5 rejected                                         | Unit                        | Pass   |
| PUBG Mobile squad of exactly 4 (Rs 1,000, not Rs 4,000)                                           | E2E, component              | Pass   |
| MUN delegate (BULC Rs 1,000, social included)                                                     | E2E, unit                   | Pass   |
| Outsider individual entry (Rs 1,000, social included, no add-on offered)                          | E2E, unit                   | Pass   |
| Mixed BULC/outsider team and BULC team social add-on — no invented total                          | Unit, component             | Pass   |
| CTF 24/25 → last seat accepted, then sold out                                                     | Unit, component, E2E        | Pass   |
| Clash by email or phone, including team members; duplicate members in a team                      | Unit, component, E2E        | Pass   |
| Rejected entry releases its seat and clash lock                                                   | Unit, component             | Pass   |
| Closed competition, global switch, deadline passed                                                | Unit, component, E2E        | Pass   |
| Fee change mid-registration requires acknowledgement                                              | Unit, component             | Pass   |
| Network failure with safe retry; repeated clicks create one record                                | Unit, component             | Pass   |
| Missing / invalid / oversized payment evidence                                                    | Unit, component             | Pass   |
| Admin approve once, reject with required reason, refuse repeat decisions                          | Unit, component, E2E        | Pass   |
| Admin filters, search, pagination, per-competition CSV                                            | Unit, component, browser    | Pass   |
| Unknown routes → branded 404 (public and admin paths)                                             | Component, E2E              | Pass   |
| No network requests during registration                                                           | Unit (`fetch` never called) | Pass   |

The fee scenarios in the specification's acceptance matrix (Section 12.1) are
encoded one-to-one in `src/domain/registration/fees.test.ts`.

## 5. Accessibility

- axe-core scans (WCAG 2.1 A/AA, including colour contrast) report no violations.
- Keyboard: skip link first in tab order; visible 2 px focus outline; mobile menu
  opens with the keyboard, closes on Escape and returns focus; category filters
  keep focus; wizard steps can be completed with the keyboard; focus moves to each
  step heading and to the first invalid field on errors; dialogs trap focus and
  return it to the opener.
- Labels and errors: every field has a label; hints and errors are linked with
  `aria-describedby`; status changes use live regions; status badges pair colour
  with an icon and text.
- Reduced motion: ambient animations stop when the user prefers reduced motion.

## 6. Issues found during QA and fixed

| Issue                                                                       | Fix                                                             |
| --------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Header logo's accessible name did not contain its visible text (every page) | Wordmark text spaced correctly; visible text now names the link |
| Demo scenario buttons announced as "Apply : …"                              | Explicit accessible names                                       |
| An in-sentence link relied on colour alone                                  | In-text links are underlined                                    |

Earlier steps also found and fixed: overflow at 320 px on detail pages and in the
wizard, sub-44 px header targets, a stepper width bug, a printed receipt layout
problem and flaky test timing (see `BUILD_PROGRESS.md`).

## 7. Phase 1 boundary checks

- No Firebase SDK, configuration or dependency; "Firebase" appears only in
  comments and the demo sign-in's explanation.
- No network calls in application code and no external URLs.
- No payment destinations: payment methods are empty and the payment screen says
  details will be published by the organizers.
- `liveRegistrationEnabled` is `false`; validation refuses to enable it without
  approved payment methods.
- The organizer sign-in is a labelled demo session over synthetic data; it is not
  authentication and must not be deployed as such.
- No secrets or participant data are tracked; demo data stays in memory and
  selected images never leave the browser.

## 8. Known limitations

- Demo data lives in memory: reloading or typing a URL resets it. Use in-app links
  to move between the public site and the organizer demo.
- The admin screenshot preview shows file details only (images are deliberately not
  stored in Phase 1).
- Organizer roles, society-scoped access, audit logs and content editing are Phase 2.
- Society logos, descriptions and links, speakers, judges and contact details show
  "coming soon" placeholders until supplied.

## 9. Decisions needed before Phase 2 and launch

These are tracked in `DECISIONS.md` (Q1–Q18). The most important:

1. **Voice-note requirements (Q1)** — the three voice notes sent with the brief were
   not transcribed; please confirm in writing whether they add requirements.
2. **Event date, start time and registration deadline (Q2).**
3. **Payment methods, account details and refund policy (Q7)** — live registration
   stays closed until these are supplied.
4. **Team ticket policy (Q11, Q12)** — whether outsider team fees cover a social
   ticket for every member, how mixed BULC/outsider teams are charged, and what a
   BULC team social add-on covers.
5. **Operational policies (Q16, Q17)** — seat holds on pending payments, rejection
   and resubmission, late payments, duplicate social tickets.
6. **Admin access, email provider, upload limits, privacy and retention (Q18).**
7. **Content still to be supplied (Q3–Q5, Q8–Q10, Q13–Q15)** — competition details,
   speakers, judges, logos and links, contact details, RIZQ Little Stars
   confirmation, outsider student ID requirement, optional fields, session sign-up.
