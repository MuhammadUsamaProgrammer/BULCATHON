# Phase 2 — Production backend plan

- **Status:** proposed, awaiting owner approval. No Phase 2 code has been
  written yet.
- **Branch:** `feat/phase2-backend`, from `de0957d` (U9 complete). Nothing from
  this branch is merged into `main` or deployed to production without approval.
- **Authorized:** backend development and testing with synthetic data and
  isolated test resources.
- **Not authorized:** activating real registrations, deploying the production
  backend, writing to production data, or marking the legal pages approved.

The repository is public. This plan, the code and the tests name environment
variables but never contain their values, organizer account details or other
private configuration.

## 1. What already exists

The Phase 1 architecture was built for this step, so most of Phase 2 is
replacing mock services behind existing contracts.

| Layer                                         | State today                                                                                                                                                                                                                                          | Phase 2 use                                                                                                    |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Service contracts (`src/services/contracts/`) | `ContentService`, `RegistrationService`, `AuthService`, `AdminService` return typed `Result<T>` errors (`closed`, `sold_out`, `duplicate`, `quote_changed`, `policy_unresolved`, `coupon_invalid`, `unauthorized`, …). The UI depends only on these. | New API-backed implementations; the UI keeps working unchanged.                                                |
| Domain logic (`src/domain/`)                  | Pure TypeScript, no browser dependencies: fees, coupons, conflicts, request validation, registration status, settings validation, admin queries and CSV export.                                                                                      | Imported by the server, so prices, coupon rules and conflict checks are computed by the same code as the demo. |
| Mock services (`src/services/mock/`)          | Already mirror the server checks: validation, re-quote, open state, capacity, conflicts, coupon re-validation, zero-payable block, idempotency.                                                                                                      | Kept for the demo, and used as the reference behaviour the server must match.                                  |
| Event content (`src/data/eventContent.ts`)    | Code-defined and validated; `liveRegistrationEnabled: false`; `payment.methods: []`; `refundPolicy: null`; `deadline: null`; `allowZeroPayable: false`.                                                                                              | Stays the source of event text and fees (see A3). Operational settings move to Firestore.                      |
| Admin UI                                      | Dashboard, filters, search, review, approve/reject, coupons, settings, exports, behind a demo session.                                                                                                                                               | Same screens; the sign-in becomes Firebase Authentication in live mode.                                        |
| Gaps                                          | No persistence, demo sign-in, files never leave the browser, simulated email, client-side exports.                                                                                                                                                   | Closed by this plan, except email (L8 undecided).                                                              |

## 2. Architecture

```
Browser (Vite SPA, same pages)
 ├─ public pages ── static content in the bundle
 ├─ registration ── POST /api/registrations (JSON + screenshot, one request)
 └─ /admin ──────── Firebase Auth (email/password) → ID token → /api/admin/*
                         │
Vercel functions (Node 22, a few catch-all handlers)
 ├─ firebase-admin: Firestore (all reads/writes), Auth (ID token checks)
 └─ Google Drive REST (fetch) with the organizer OAuth refresh token
                         │
 Cloud Firestore (Spark)            Google Drive (organizer account)
 server-only; rules deny all        one private app folder; drive.file
```

| #   | Choice                                                                                                                                                                                                                                                     | Why                                                                                                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | **Everything goes through the server.** The browser never reads or writes Firestore. Firestore rules deny all client access (`allow read, write: if false`); the Admin SDK on Vercel is the only writer.                                                   | The most restrictive rules possible, one place to enforce prices, capacity and coupons, and no PII readable from a public API key.                                            |
| A2  | **The browser uses Firebase only for organizer sign-in** (`firebase/auth`), loaded lazily in the admin chunk and initialized without the auth iframe. Public pages never load Firebase.                                                                    | Keeps the public bundle as it is; email/password sign-in needs no popup or redirect.                                                                                          |
| A3  | **Event content stays in code.** The server imports the same `eventContent.ts`, so fees cannot drift between screen and server. Firestore holds only operational state: live switch, open/closed, deadline, caps, counters, payment methods once approved. | Four days to the event: a content editor is out of scope. Content changes stay reviewed in Git. (Departs from spec step 2.2, which proposed Firestore as the content source.) |
| A4  | **A build-time mode switch**, `VITE_DATA_MODE=demo \| live`, defaulting to `demo`. In `demo` the site is exactly today's preview. `live` uses the API services. Production stays `demo` until go-live is approved.                                         | The demo is preserved, and the Firebase variables already set in Vercel Production cannot activate anything by themselves.                                                    |
| A5  | **A second, server-side gate:** submissions are accepted only when `config/registration.liveEnabled` is true, a payment method is configured and the deployment is Production. Default: false.                                                             | Real registration stays off even if a live-mode build is deployed by mistake.                                                                                                 |
| A6  | **One request per submission**: the registration JSON and the payment screenshot together (≤ 4 MB file), with an idempotency key.                                                                                                                          | Fits Vercel's 4.5 MB request limit, lets the server check the file before it reaches Drive, and avoids two-step orphan states.                                                |
| A7  | **Google Drive through plain REST calls** (`fetch`), not the `googleapis` package.                                                                                                                                                                         | Small cold starts, full control over token refresh and error handling, easy to fake in tests.                                                                                 |
| A8  | **Few functions:** `api/registrations.ts`, `api/public/[...route].ts`, `api/admin/[...route].ts`, `api/cron/cleanup.ts`. Handlers are plain `(Request) => Response` functions in `server/`.                                                                | Stays well inside Vercel plan limits; the same handlers run in tests and in a local dev server without the Vercel CLI.                                                        |
| A9  | **Shared-code bundling is verified first (P0 spike).** `src/domain` uses extension-less imports and two `@/data` aliases, which plain Node ESM cannot resolve. P0 proves the chosen build on a protected Vercel preview before anything else is built.     | The main technical risk; fallbacks are pre-bundling functions with esbuild or converting the shared modules to relative imports.                                              |

## 3. Firestore schema

All documents are server-only. Amounts are integer PKR; times are Firestore
timestamps; every document carries `schemaVersion`.

| Path                                  | Contents                                                                                                                                                                                                                                                                                                                |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/registration`                 | `liveEnabled` (false), `globalOpen`, `deadline` (null), `paymentMethods` ([] until V2), `allowSyntheticCnic` (non-production only), `updatedAt`, `updatedBy`                                                                                                                                                            |
| `config/storage`                      | Drive `folderId`, folder name, creation time, `health` (`ok` / `reauthorization_needed`) and last error code                                                                                                                                                                                                            |
| `competitions/{id}`                   | Operational state only: `registrationOpen`, `cap` (null = uncapped), counters `pending`, `confirmed`                                                                                                                                                                                                                    |
| `registrations/{id}`                  | The existing `RegistrationRecord` shape (opaque ID, mode, tier, competition, participant and team details, fee snapshot with discount, sender details, status, history) with CNICs **masked only**, screenshot metadata (`driveFileId`, MIME type, size, SHA-256), `lockIds`, `createdAt`, `updatedAt`, `isDemo: false` |
| `registrations/{id}/private/identity` | CNIC numbers encrypted with AES-256-GCM, per person                                                                                                                                                                                                                                                                     |
| `locks/{hmac}`                        | One document per person, identifier and conflict scope (clash group, or DJ Night ticket): `registrationId`, `kind`, `createdAt`. IDs are keyed hashes, never raw emails, phones or CNICs.                                                                                                                               |
| `idempotency/{hmac}`                  | Payload fingerprint, `state` (`in_progress` / `done`), `registrationId`, `expiresAt`                                                                                                                                                                                                                                    |
| `coupons/{CODE}`                      | The existing `Coupon` plus counters `uses`, `confirmedUses`, `discountGiven`; history entries                                                                                                                                                                                                                           |
| `uploads/{id}`                        | `driveFileId`, `state` (`staged` / `attached` / `deleted`), `registrationId`, `createdAt` — for orphan clean-up                                                                                                                                                                                                         |
| `rateLimits/{hmac}`                   | Fixed-window counters with `expiresAt`                                                                                                                                                                                                                                                                                  |
| `audit/{autoId}`                      | `at`, `actorUid`, `action`, `target`, non-PII details (verification decisions, coupon and settings changes, exports, screenshot views)                                                                                                                                                                                  |
| `stats/summary`                       | Counts by status and competition, updated in the same transactions, so the dashboard costs a few reads                                                                                                                                                                                                                  |

Differences from the earlier specification: no `adminUsers` collection (the
owner named a single organizer account, enforced by `ADMIN_UID`) and no email
outbox (L8 is undecided). Both can be added later without changing records.

## 4. API contracts

Responses use the existing `Result<T>` JSON, so the UI's error handling is
unchanged. Every endpoint validates its input strictly (unknown fields
rejected, length and count limits) and returns `Cache-Control: no-store`
unless stated otherwise.

**Public** (same-origin `Origin` check on POST; rate-limited):

| Endpoint                              | Returns                                                                                                                 |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `GET /api/public/status`              | Live switch, global open state and deadline; per competition only "open" or "closed" — never counts (F06). Cached 15 s. |
| `POST /api/public/quote`              | Server quote for a `QuoteInput`                                                                                         |
| `POST /api/public/coupon-preview`     | Quote with the code applied, or `coupon_invalid`. Tighter rate limit against code guessing.                             |
| `POST /api/registrations` (multipart) | `request` JSON, `idempotencyKey`, `screenshot` file → `SubmissionReceipt` with `isDemo: false`                          |

**Admin** (`Authorization: Bearer <Firebase ID token>`; verified with
`checkRevoked`; the UID must equal `ADMIN_UID`, otherwise 403 and an audit
entry):

| Endpoint                                                                                | Purpose                                                                                                                       |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/admin/summary`                                                                | Dashboard counts and capacity (from `stats/summary` and `competitions/*`)                                                     |
| `GET /api/admin/registrations?updatedSince=`                                            | Registrations without CNICs or files; incremental sync so filters and search run in the browser with the existing domain code |
| `GET /api/admin/registrations/{id}`                                                     | Full record with masked CNICs                                                                                                 |
| `GET /api/admin/registrations/{id}/screenshot`                                          | Image bytes streamed from Drive; `no-store`, `nosniff`, sandboxing CSP; audited                                               |
| `POST /api/admin/registrations/{id}/verify`                                             | `{ decision, reason?, expectedStatus }` → transactional pending → confirmed/rejected                                          |
| `GET`, `PUT /api/admin/settings`                                                        | Open/closed, deadline, caps (never below current holds), live switch (refused until prerequisites are met)                    |
| `GET`, `POST`, `PATCH /api/admin/coupons`, `POST …/{code}/enable \| disable \| archive` | The existing coupon rules, enforced on the server                                                                             |
| `GET /api/admin/export?scope=`                                                          | CSV built on the server with the existing export code (no CNICs, screenshots or files; formula-injection guard); audited      |
| `GET /api/admin/health`                                                                 | Whether Firestore, Drive and configuration are working, without revealing any values                                          |

`GET /api/cron/cleanup` runs once a day with `CRON_SECRET`. It removes orphaned
Drive uploads, expired idempotency and rate-limit documents, and checks that
counters match the registrations.

Early conflict checks (`checkConflicts`) would let anyone learn whether an
email or phone number is registered. In live mode they run only at submission,
and messages name the person ("Member 2") but not which competition they
entered (decision P-07).

## 5. Registration submission

1. Parse the multipart body (Node 22 `Request.formData()`), with a 4.5 MB total
   cap and the file ≤ 4 MB.
2. Check the rate limit (keyed hash of IP and of email) and the idempotency key.
   A retry with the same payload returns the original receipt; a different
   payload returns `conflict`; a request still in progress returns
   `unavailable`.
3. Validate with `validateRegistrationRequest`. Check the file's signature
   (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF….WEBP`) and require it to
   match the declared type. The stored name is generated
   (`{registrationId}-payment.{ext}`); the original name is kept as metadata
   only.
4. Run fast checks outside the transaction (live gate, open state, quote,
   coupon, capacity, locks) so doomed requests never upload a file.
5. Upload the file to Drive and record `uploads/{id}` as `staged`.
6. **One Firestore transaction** (all reads before writes):
   - re-reads `config/registration`, `competitions/{id}`, the coupon, every
     lock and the idempotency document;
   - re-computes the quote on the server and compares it with the acknowledged
     total and config version (`quote_changed`);
   - rejects policy-blocked quotes (`requiresPolicyApproval`, zero payable);
   - checks capacity (`pending + confirmed < cap`) and the coupon limit;
   - creates the locks, increments the counters and coupon uses, writes the
     registration (Pending verification) and the encrypted identity document,
     updates `stats/summary`, marks the upload `attached` and stores the
     idempotency result.
7. If the transaction fails, delete the Drive file (best effort; the daily
   clean-up catches anything left) and return the specific error.

Lock semantics mirror `findRegistrationConflicts` exactly. Shared test vectors
run against both the mock and the server, so the demo and production agree.

On verification, approve moves pending to confirmed and updates counters.
Reject releases the registration's locks, capacity and coupon use (proposed
default V37), in one transaction that checks `expectedStatus`, so a repeated
click cannot change counts twice.

## 6. Google Drive storage

- **Credentials:** the refresh token stays on the server. Access tokens are
  cached per instance and refreshed when they expire or on a 401.
  `invalid_grant` sets `config/storage.health = reauthorization_needed`. New
  submissions then return `unavailable` ("Payment uploads are paused; nothing
  was submitted") and the admin dashboard shows a banner. A documented local
  script lets the owner mint a new refresh token without pasting it anywhere
  but Vercel.
- **Folder:** created once ("BULCATHON 2026 — Payment proofs") under a
  Firestore lock; its ID is stored in `config/storage`. If the document is
  missing, the folder is found again by its `appProperties` (with `drive.file`
  the app sees only files it created). Staging uses its own account and folder.
- **Privacy:** files are uploaded with `writersCanShare: false` and
  `copyRequiresWriterPermission: true`. No permission is ever created, and
  after upload the server checks that no permission other than the owner's
  exists. Files are only read back by the admin screenshot endpoint.
- **Size:** Vercel functions accept at most 4.5 MB per request, so screenshots
  are capped at **4 MB** (the current proposed limit is 5 MB; decision P-05).
  The wizard checks this before upload.
- **Pitch decks and product visuals** (proposed 10 MB / 3 × 5 MB) cannot go
  through a function. Options: (a) the server opens a resumable Drive upload
  session, the browser uploads directly to Google's upload URL (no Google
  sign-in for participants), and the server checks the file afterwards;
  (b) a 4 MB cap through the server; (c) a link instead of a file. This needs
  L7 and V8. **Until decided, live Launchpad Live registrations are blocked**;
  everything else can go live.
- **Orphans:** a staged upload whose transaction failed is deleted
  immediately; the daily job deletes any `staged` upload older than an hour and
  checks that every registration's file exists.

## 7. Security model

| Concern                  | Measure                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Organizer authentication | Firebase email/password. The server verifies every ID token (`verifyIdToken(token, true)`, so revoked sessions fail) and requires `uid === ADMIN_UID`. The client route guard is convenience only.                                                                                                                                                                 |
| Other Firebase accounts  | The web API key is public by design; anyone could create an account through it, and that account gets nothing. Owner hardening: turn off self sign-up where the console offers it, enable email enumeration protection, list only the production domain (and `localhost` for development) as authorized domains, and restrict the API key to the site's referrers. |
| Firestore                | Rules deny all client access; tested with the emulator. Only the Admin SDK writes.                                                                                                                                                                                                                                                                                 |
| Prices and coupons       | Always recomputed on the server; the client's total is only compared, never trusted. Coupon limits and capacity are enforced inside the transaction.                                                                                                                                                                                                               |
| Concurrency              | Capacity, coupon uses, locks and idempotency are all inside one transaction; Firestore retries conflicting transactions. Test: 26 concurrent CTF entries against a cap of 25 → exactly 25 accepted.                                                                                                                                                                |
| CNICs                    | Masked in the registration document; full numbers encrypted (`PII_ENCRYPTION_KEY`) in a sub-document that list and export endpoints never read. Duplicate checks use keyed hashes (`PII_HASH_KEY`).                                                                                                                                                                |
| Files                    | Signature, type and size checks; generated names; private Drive files; admin-only, audited retrieval; never exported.                                                                                                                                                                                                                                              |
| Abuse                    | Firestore-backed rate limits per hashed IP and email (submissions, coupon previews, status); body size caps; origin check; honeypot field. Optional bot check (Cloudflare Turnstile) only if approved (P-09).                                                                                                                                                      |
| Logs                     | Structured, with a request ID. Emails, phones, CNICs, names, tokens and file contents are never logged; errors log codes only.                                                                                                                                                                                                                                     |
| Secrets                  | Only in Vercel environment variables, scoped per environment. No secret has a `VITE_` prefix. A test keeps server code out of the browser bundle and lists exactly which `VITE_` variables browser code may read.                                                                                                                                                  |
| Headers                  | The CSP gains only the Firebase Auth endpoints (`identitytoolkit.googleapis.com`, `securetoken.googleapis.com`) for the admin. `vercel.json` stops rewriting `/api/*` to the app.                                                                                                                                                                                  |
| Demo                     | `demo` mode is byte-for-byte today's behaviour; demo sign-in and demo controls never appear in `live` builds.                                                                                                                                                                                                                                                      |

## 8. Environment variables

The 12 existing variables are used as named. Additional ones:

| Variable             | Scope                  | Purpose                                                                 |
| -------------------- | ---------------------- | ----------------------------------------------------------------------- |
| `VITE_DATA_MODE`     | Frontend, not secret   | `demo` (default) or `live`. Unset in Production until go-live approval. |
| `PII_ENCRYPTION_KEY` | Backend secret         | 32-byte key for CNIC encryption at rest                                 |
| `PII_HASH_KEY`       | Backend secret         | 32-byte key for lock, idempotency and rate-limit hashes                 |
| `CRON_SECRET`        | Backend secret         | Authenticates the daily clean-up (Vercel sends it automatically)        |
| `TURNSTILE_*`        | Optional, only if P-09 | Bot check                                                               |

The owner generates keys locally (for example
`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`)
and enters them in Vercel; they are never pasted into chat. The server
validates its configuration at start-up and fails closed: a missing variable
disables the affected endpoints with a 503, it never falls back to mock data.
Staging gets its own values in Vercel's **Preview** scope. Production values
are never copied to Preview or Development.

## 9. Platform limits

| Platform           | Limit                                                                                                                                                                                           | Effect on the plan                                                                                                                                                                                 |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Firebase Spark     | No Cloud Storage buckets or Cloud Functions; Firestore free quota of 1 GiB stored, 50,000 reads, 20,000 writes and 20,000 deletes per day; no managed backups.                                  | Drive for files, Vercel for code. About 10–15 writes per registration and incremental admin sync keep daily use well under quota. Backup: a daily private JSON export to Drive if approved (P-10). |
| Firestore          | Transactions retry on contention, have a 500-write maximum and must read before writing; one hot document per capped competition.                                                               | Fine at event scale; the concurrency test covers it.                                                                                                                                               |
| Google OAuth       | **Refresh tokens for an app in "Testing" status expire after 7 days.** Tokens can also be revoked by password changes or by the user.                                                           | Blocker B1: the OAuth app must be "In production" (no extra review is needed for `drive.file`). Health check and re-authorization procedure above.                                                 |
| Google Drive       | Files count against the organizer account's storage (15 GB free); `drive.file` sees only app-created files; API quotas are far above event needs.                                               | Folder and file IDs are stored in Firestore; the account must not be deleted or emptied during the event.                                                                                          |
| Vercel functions   | 4.5 MB request and response bodies; no shared memory between instances; cold starts (firebase-admin adds about 1–2 s); duration and cron frequency depend on the plan (Hobby: cron once a day). | 4 MB screenshots; rate limits in Firestore; `maxDuration` set explicitly; daily clean-up.                                                                                                          |
| Vercel regions     | Functions default to Washington, D.C. (`iad1`).                                                                                                                                                 | Set the function region next to the Firestore location (blocker B3).                                                                                                                               |
| Vercel Hobby terms | Hobby is for non-commercial use; the event charges entry fees.                                                                                                                                  | Owner to confirm the plan fits (B10).                                                                                                                                                              |
| Vercel previews    | Protected by Vercel Authentication.                                                                                                                                                             | Good for staging; automated tests use a protection-bypass token stored as a GitHub secret if needed.                                                                                               |

## 10. Checkpoints

Effort is focused engineering time for one developer, excluding owner actions
and review waits.

| #   | Checkpoint                     | Work                                                                                                                                                                                                                                        | Acceptance criteria                                                                                                                                                                                                             | Effort  |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| P0  | Foundations and bundling spike | Dependencies (`firebase`, `firebase-admin`), `server/` and `api/` layout, config validation, `.env.example`, emulator config, deny-all `firestore.rules` with tests, `/api` excluded from the SPA rewrite, mode switch, updated safety test | A health function runs on a protected preview with staging values; emulator tests run locally and in CI; all Phase 1 tests pass; `demo` build unchanged; no secrets in the bundle (fake-value build scan)                       | 4–6 h   |
| P1  | Server core                    | Firestore repositories, config documents, auth middleware, rate limits, idempotency, logging with redaction, error mapping, staging seed script (configuration only, no participants)                                                       | Tests: missing, invalid, expired, revoked and non-admin tokens are refused; rate limits; config fails closed                                                                                                                    | 6–8 h   |
| P2  | Drive storage                  | Token manager, folder create-or-reuse, upload, download, delete, permission check, file signature checks, health state                                                                                                                      | Fake-Drive tests for every failure path (expired token, `invalid_grant`, 5xx, partial upload); staging smoke test: private file with no permissions, admin-only retrieval                                                       | 6–8 h   |
| P3  | Registration backend           | Status, quote, coupon preview, the submission transaction, locks, counters, orphan handling, daily clean-up                                                                                                                                 | Emulator tests: exactly 25 of 26 concurrent CTF entries; a coupon limit of N holds under N+1 concurrent uses; idempotent retries; tampered totals refused; closed, deadline and policy-blocked cases; lock parity with the mock | 10–12 h |
| P4  | Live public services           | API services behind the existing contracts, wizard file upload, live receipts, error states, `VITE_DATA_MODE`                                                                                                                               | Component tests with fetch mocks; Playwright against the local server and emulator; all existing demo tests unchanged                                                                                                           | 6–8 h   |
| P5  | Live admin                     | Firebase sign-in, summary, list sync, detail, screenshot viewer, verify, settings, coupons, exports, audit log                                                                                                                              | Every admin endpoint refuses non-admins; verify is idempotent and rejection releases holds; exports exclude CNICs and files; end-to-end on the emulator                                                                         | 10–12 h |
| P6  | Hardening and staging QA       | Security review, quota estimate, load and concurrency test on staging, accessibility of new states, runbooks (Drive re-authorization, incident, rollback, go-live checklist)                                                                | All checks pass on staging with synthetic data; findings fixed or listed                                                                                                                                                        | 6–8 h   |
| P7  | Go-live gate (stop)            | Production configuration only with approval: Firestore rules, config documents, `VITE_DATA_MODE=live`; `liveEnabled` stays false until the organizers' decisions are in                                                                     | Owner approval at each step; production smoke test without data changes                                                                                                                                                         | 2–3 h   |

**Total:** about 50–65 hours of engineering.

**Shortest path for 16 December.** The minimum for real registrations is P0–P4
plus the core of P5 (sign-in, list, detail, screenshot, verify), about 36–44
hours, with coupon editing, server exports and settings editing following.
Even that only works if blockers B1–B7 are cleared within a day or two. Real
online registration before 16 December is **at risk**. The organizers should
set a go/no-go date and decide their own fallback if it is missed.

## 11. Testing and preview strategy

- **Local and CI:** Firebase Emulator Suite (Firestore and Auth; Java and the
  Firebase CLI are available here) plus an in-process fake Drive. CI runs the
  emulator tests on every `feat/**` push with no secrets. No test touches
  Google or production.
- **Staging:** a separate Spark project (for example `bulcathon-2026-staging`)
  and a separate test Google account with its own OAuth client and refresh
  token, entered only in Vercel's **Preview** scope. Branch previews are behind
  Vercel Authentication. Synthetic data only (CNICs starting `00000`,
  `example.com` emails); `allowSyntheticCnic` is honoured only outside
  Production.
- **Production:** untouched until P7 approval. No test registrations in
  production without explicit approval. Nothing on this branch reaches
  Production until it is merged into `main`, which needs approval.
- **Existing suites:** the 446 unit and 57 Playwright tests keep running in
  `demo` mode on every commit.

## 12. Blockers and decisions

**Owner actions** (needed before or during development):

| #   | Needed                                                                                                                                                                                                                                                    | Blocks                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| B1  | Set the Google OAuth app's publishing status to "In production"; otherwise the Drive refresh token expires 7 days after it was issued (around the event).                                                                                                 | Drive uploads in production        |
| B2  | Staging resources: a staging Firebase project, a test Google account with its own OAuth client and refresh token, and their values in Vercel's Preview scope. Without them, testing is emulator-only and the first real Drive test happens in production. | P0 spike, P2 and P6 staging checks |
| B3  | The Firestore database location (Firebase console → Firestore), to place the functions next to it.                                                                                                                                                        | P0                                 |
| B4  | Firebase Auth hardening listed in section 7.                                                                                                                                                                                                              | P7                                 |
| B5  | Generate `PII_ENCRYPTION_KEY`, `PII_HASH_KEY` and `CRON_SECRET` (Preview and Production).                                                                                                                                                                 | P1 on staging; P7                  |
| B10 | Confirm the Vercel plan fits a fee-charging event.                                                                                                                                                                                                        | P7                                 |

**Organizer decisions** (development continues; affected live features stay
blocked):

| #   | Needed                                                                                                                    | Until decided                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| B6  | Payment receiving account (V2) and sender detail scope (V3 / L10)                                                         | Live switch refused                                                                                                         |
| B7  | Refunds (L11), deadline (L13), mixed-team fees (V5), coupon rules (V4 / L14), retention (L3), access (L4), legal approval | Ambiguous team totals blocked; no deadline enforced; no coupons created; live switch refused until legal pages are approved |
| B8  | Pitch deck and visual storage (L7 / V8)                                                                                   | Live Launchpad Live registration blocked                                                                                    |
| B9  | Notifications (L8)                                                                                                        | No emails; participants get the on-screen receipt and registration ID                                                       |
| B11 | One shared organizer account: every action is recorded under the same account. Acceptable, or one account per organizer?  | Single `ADMIN_UID`                                                                                                          |
| B12 | Whether the CTF cap of 25 still applies (V6)                                                                              | Cap configurable; current value kept privately                                                                              |

**Proposed engineering decisions** are recorded as P-01 to P-12 in
`DECISIONS.md`. P-01 to P-04 restate choices A1–A8. The others are: P-05 a 4 MB
screenshot cap; P-06 a single organizer via `ADMIN_UID`; P-07 no early
conflict lookups in live mode; P-08 encrypted CNICs and keyed hashes; P-09 an
optional bot check; P-10 a daily private backup to Drive; P-11 organizer
sessions that end when the browser closes; P-12 one transaction per
submission and per verification.
