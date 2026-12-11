# Official revision handoff (organizer review of 10 Dec 2026)

This document hands over the website revision requested after the organizers'
review on 10 December 2026. It covers the 13 reviewer changes (F01–F13), the
updated 10 December brief, the legal pages and Google ownership verification
added on 12 December (U9), what changed in the code, how it was tested, and
what the organizers still need to decide before real registrations open.

- **Branch:** `feat/official-review-dec10`, pushed to GitHub, on top of `main`
- **Live site:** <https://bulcathon.vercel.app> is unchanged. Nothing has been
  merged into `main` or deployed to production.
- **Preview:** Vercel built the branch (status "success" on `fa19f87`) at
  `https://bulcathon-git-feat-official-review-dec10-usama-e397.vercel.app`. The
  preview is behind Vercel login, so it was not opened during this review;
  every check below ran against a local production build.
- **Phase:** Phase 1 (frontend with mock data). No backend, Firebase, payment
  or email integration. Registration, payment and the organizer console are
  labelled demos and accept synthetic data only. The Phase 2 services
  (Firestore, Firebase Authentication, Google Drive API, Vercel functions) are
  set up on the owner's side but not connected; Phase 2 has not started.

## Reviewer changes

| ID  | Request                                          | Status | What was done                                                                                                                                                                                                 |
| --- | ------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F01 | Society logos                                    | Done   | The six supplied society marks and the university mark, at their own proportions on tiles of their own background colour, on the home page, cards, competition pages and the Organizers page.                 |
| F02 | Date 16 December                                 | Done   | 16 December 2026 everywhere. The countdown counts to the event day because no start time has been announced; no start time is shown or implied.                                                               |
| F03 | Remove "Who: Students from all universities"     | Done   | Removed from the hero and the invitation. Eligibility stays in the general rules and FAQ.                                                                                                                     |
| F04 | Highlight DJ Night; separate DJ ticket purchase  | Done   | A DJ Night feature on the home page, its own page, and a DJ Night ticket that can be bought without entering a competition (`/register?mode=dj-night`).                                                       |
| F05 | Cards show Rs 8,000 prize pool                   | Done   | Each competition card shows its Rs 8,000 prize pool.                                                                                                                                                          |
| F06 | Remove public seat counts                        | Done   | No seat numbers, progress bars or scarcity wording on the public site. A full or closed competition shows "Registration closed". Organizers still see caps in the admin.                                      |
| F07 | Bigger Startup card with benefits                | Done   | Launchpad Live is a large featured card with its benefits.                                                                                                                                                    |
| F08 | Bigger MUN card                                  | Done   | MUN is a large featured card with its awards.                                                                                                                                                                 |
| F09 | Social links for all societies                   | Done ¹ | Every society has a place for its links on the Organizers and FAQ pages.                                                                                                                                      |
| F10 | Separate social page (DJ Night)                  | Done   | `/dj-night`; the old `/social` path redirects to it.                                                                                                                                                          |
| F11 | Discount coupon in registration and admin        | Done   | Participants apply one optional code at the fee summary; organizers create, edit, disable and archive codes at `/admin/coupons` with usage counts and history. No code exists until an organizer creates one. |
| F12 | Sender account details instead of transaction ID | Done   | Payment asks for the account holder, bank or wallet, and last 4 digits only. Older records keep their transaction ID, marked as legacy.                                                                       |
| F13 | Outsiders give CNIC, not student ID              | Done   | Students from other universities (and outsider teammates) give a CNIC number; the student ID upload is gone. CNICs are masked in the admin and never exported.                                                |

¹ The links themselves were not supplied, so the pages say "Social links
coming soon". No handles were guessed (open question V1).

## Other changes from the 10 December brief

- Event catalog: 6 organizing societies, 5 divisions (Tech, Creative, Startup,
  Debate, Gaming), 11 competitions, 2 free sessions, Rs 88,000 in prizes. The
  "Business" division is now "Startup"; old links still work.
- Official rules, submission and judging text for each competition. Sections
  the brief does not cover are left out rather than shown as "coming soon".
- New pages: DJ Night, Organizers, Fees & Prizes and General Rules; Sessions
  and FAQ & Contact restyled. Navigation lists Competitions, DJ Night,
  Sessions, Organizers, Fees & Prizes, Rules and FAQ & Contact.
- Registration asks two questions first ("What are you registering for?" and
  "Where do you study?"). Launchpad Live needs a pitch deck and accepts a
  prototype link and up to three product visuals. PUBG squads are identified by
  their captain.

## Legal pages and Google ownership verification (U9)

| Item                          | Status  | Details                                                                                                                                                                                                 |
| ----------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google verification file      | Done    | `public/google70049ef99562599d.html`, unchanged and kept. Served from the site root with HTTP 200 and its exact bytes, not `index.html`.                                                                |
| Privacy Policy (`/privacy`)   | Draft ² | Collected data (contact details, enrollment numbers, CNICs, sender details, screenshots), purposes, Firebase, Firestore, Google Drive, Vercel, `drive.file`, Limited Use, security, retention, contact. |
| Terms & Conditions (`/terms`) | Draft ² | Registration, responsibilities, competition rules, payment verification, confirmation, discount codes, DJ Night tickets, conduct, cancellations and refunds.                                            |
| Footer links                  | Done    | Privacy Policy and Terms & Conditions on every public page, including the home page.                                                                                                                    |

² Each section says whether it applies to the preview now or once real
registration opens. Sixteen points the organizers have not decided are shown
as "To be confirmed by the organizers" (L1–L16 below); both pages say they are
drafts until approved.

**Verification URL** (works once `main` is deployed):
<https://bulcathon.vercel.app/google70049ef99562599d.html>. Google Search
Console can verify the property only after that deploy. The privacy policy URL
for the OAuth consent screen will be <https://bulcathon.vercel.app/privacy>.

### Decisions needed for the legal pages

| #   | Decision needed                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------ |
| L1  | Organization formally responsible for registration data, and who maintains the policy                              |
| L2  | Contact email for privacy questions and data requests                                                              |
| L3  | Retention periods for registration records, CNIC numbers, sender details, payment screenshots and pitch files      |
| L4  | Organizer roles allowed to see CNIC numbers and payment screenshots; whether societies see only their competitions |
| L5  | Whether judges or co-organizer societies receive participant details, and which                                    |
| L6  | How access, correction and deletion requests are verified and answered, and what must be kept                      |
| L7  | Where pitch decks and product visuals are stored in production                                                     |
| L8  | How participants are told about status changes, and which email service (if any) sends them                        |
| L9  | Confirm one organizer-controlled Google account is used for Drive and `drive.file` is the only scope               |
| L10 | Whether the last four digits of the sender account are enough to verify a payment (V3)                             |
| L11 | Cancellation and refund policy, including changes to or cancellation of the event                                  |
| L12 | Payment account, payment deadline, late or mismatched payments, rejection and resubmission                         |
| L13 | Registration deadline                                                                                              |
| L14 | Final discount code rules: 100% codes, DJ Night add-ons, code use after rejection                                  |
| L15 | DJ Night start time, entry checks, ticket transfers and team coverage                                              |
| L16 | Any further clauses: photography, ownership of competition work, liability                                         |

The drafts also make commitments the organizers must agree to and Phase 2 must
honour: information is not sold, not used for advertising and not shared with
others for their own purposes; Google API data follows the Google API Services
User Data Policy, including Limited Use, and is not used to train AI models;
payment screenshots stay private with no sharing links; exports never include
CNICs or screenshots; changes are posted with a new date.

## What changed in the code

| Area              | Routes and files                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Content and rules | `src/data/eventContent.ts`, `src/domain/types.ts`, `src/domain/validateContent.ts`, `src/domain/eventDate.ts`, `src/domain/djNight.ts`                                                     |
| Public pages      | `/`, `/competitions`, `/competitions/:id`, `/dj-night` (`/social`), `/organizers` (`/societies`), `/fees-prizes`, `/rules`, `/sessions`, `/faq`; home sections in `src/components/home/`   |
| Legal (U9)        | `/privacy`, `/terms`; `src/data/legalContent.ts`, `src/domain/legal.ts`, `src/components/legal/`, footer links in `src/components/layout/Footer.tsx`; `public/google70049ef99562599d.html` |
| Registration      | `/register` (`?competition=`, `?mode=dj-night`); wizard steps in `src/components/registration/`; `src/domain/registration/` (`cnic.ts`, `sender.ts`, `coupons.ts`, validation, request)    |
| Organizer console | `/admin` (DJ Night filter and guest list export, discounts), `/admin/coupons` (new), `/admin/registrations/:id`; `src/domain/admin/`                                                       |
| Services (mock)   | `src/services/contracts/` (coupon preview, coupon admin), `src/services/mock/` (in-memory store, synthetic `DEMO-` codes via a demo control)                                               |
| Tests             | Unit and component tests beside the code; `e2e/` (scenarios, accessibility, responsive, release, legal); `src/app/productionSafety.test.ts`                                                |

Decisions taken during the revision are recorded in `DECISIONS.md` (V0a–V49,
L1–L16), and the step-by-step log with every test run is in
`BUILD_PROGRESS.md` (U0–U9).

## Tests (final run, 12 December 2026)

| Check                                               | Result                                                                                                      |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run check` (format, lint, types, tests, build) | Pass: 31 files, 446 tests                                                                                   |
| `npx playwright test`                               | Pass: 57 tests (journeys, scenarios, axe WCAG 2.1 A/AA, keyboard, reduced motion, 6 widths, release, legal) |
| GitHub Actions on the branch                        | Green on every checkpoint; latest run 48883031655 for `46e2782` (both jobs)                                 |

Responsive checks cover 1440, 1024, 768, 390, 375 and 320 px. Security checks
for U9: browser code reads no environment variable except the build mode, no
Firebase or Google client is bundled, and a build with fake values for typical
backend variable names leaked none of them, so the variables already set on
Vercel cannot switch anything on. Screenshots were
taken locally during each checkpoint and are not committed; they contain
synthetic data only.

## Decisions the organizers still need to make

These are not guessed anywhere on the site. Each has a safe behaviour until
it is answered.

| #   | Needed from the organizers                                                                              | Until then                                                                        |
| --- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| V1  | Official social links for the six societies                                                             | "Social links coming soon"; no guessed or `#` links                               |
| V2  | The account that receives payments                                                                      | No payment instructions; real payment stays blocked                               |
| V3  | Which sender details are needed to verify a payment (last 4 digits, or more)                            | Account holder, bank or wallet, last 4 digits                                     |
| V4  | Coupon rules: types and limits, whether 100% codes are allowed, whether DJ add-ons can be discounted    | Proposed defaults (V35–V39); no codes active; nothing-to-pay checkout blocked     |
| V5  | Fees for teams mixing BULC and other students, and whether a team's DJ Night ticket covers every member | Base team rate shown with a "to be confirmed" notice                              |
| V6  | Schedule and clash groups, and whether the CTF limit of 25 still applies                                | One cautious clash group; the cap is kept privately and never shown               |
| V7  | CNIC for every outsider teammate; privacy notice, who may see CNICs and how long they are kept          | CNIC per outsider; the demo accepts synthetic numbers only                        |
| V8  | Pitch deck limits and accepted visual formats                                                           | PDF, PPT or PPTX up to 10 MB; JPEG, PNG or WebP visuals up to 5 MB, three at most |
| V9  | Start time, DJ Night time, speakers, contact details, refund policy and registration deadline           | Date only; missing details are left out                                           |
| V10 | Whether people who are not students can buy DJ Night tickets                                            | Name, email, phone and CNIC; university optional                                  |
| V11 | A higher-resolution university mark and a clean, transparent OWASP BULC logo                            | Supplied files used with care                                                     |

## Before real registrations can open

The preview can be approved with the missing content above. Real
registrations still need all of the following:

1. Approval to start Phase 2 (Firebase backend, real organizer sign-in and
   server-side checks for prices, coupons, capacity and clashes).
2. The payment receiving account (V2) and how payments are verified (V3).
3. Approval of the Privacy Policy and Terms & Conditions with decisions
   L1–L16, including data-handling rules for CNICs and payment details (V7).
4. Coupon policy approval (V4) before any real code is created.
5. An answer on mixed-team fees and DJ Night coverage (V5), which blocks team
   checkout where it is ambiguous.

## Next step

1. Decide L1–L16 (or approve publishing the drafts as they are) so the legal
   pages can be finalized and marked approved with an effective date.
2. With your approval, merge the branch into `main`, which redeploys
   <https://bulcathon.vercel.app>. That merge has not been done.
3. After the deploy, check the verification URL, verify the property in Google
   Search Console, then resubmit OAuth branding with the home page and
   `/privacy`.

Phase 2 does not start until you instruct it separately.
