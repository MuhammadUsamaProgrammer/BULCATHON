# Live registration: launch runbook

Real registration needs **two** separate switches, both off by default:

1. **Live build**: Vercel env `VITE_DATA_MODE=live` (Production). Without it the
   site is the demo and never shows the payment account.
2. **Accepting submissions**: Firestore document `config/registration`, field
   `liveEnabled` set to the boolean `true`, by hand in the Firebase console. No
   API or admin screen can change it.

Anything other than the boolean `true` — a missing document, a missing field,
the string `"true"`, `1`, `null` — counts as **off**: the server refuses every
submission, and the live site shows "Registration is currently closed." (the
form and the payment account are not shown). Covered by emulator and unit tests.

## Gates before setting `liveEnabled: true`

- [ ] CI green on `main` (unit, emulator integration, e2e).
- [ ] Admin smoke test below passed on production.
- [ ] Payment account confirmed (done 12 Dec 2026: ABL, MUHAMMAD SHAH ZAMAN).
- [ ] Organizer approval confirmed.
- [ ] Owner explicitly authorizes opening registrations.

## Firebase console (project `bulcathon-2026`)

1. **Firestore**: create the database (Native mode) if it doesn't exist.
2. **Rules** (Firestore → Rules), publish exactly:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if false;
       }
     }
   }
   ```

   The server uses the Admin SDK, which bypasses rules; browsers get no access.

3. **Initial document**: collection `config`, document ID `registration`, one field:

   | Field         | Type    | Value   |
   | ------------- | ------- | ------- |
   | `liveEnabled` | boolean | `false` |

   Nothing else is needed. Open/closed state, deadlines and caps are saved
   into `settings` on the same document by the admin Settings page.

4. **Authentication**: enable Email/Password; the organizer account's UID is
   the `ADMIN_UID` value in Vercel. Disable new sign-ups if offered
   (Authentication → Settings → User actions).
5. **Authorized domains**: `bulcathon.vercel.app` must be listed.
6. Optional: TTL policy on collection group `rateLimits`, field `expiresAt`.

## Google Cloud and Vercel

- OAuth consent screen: publishing status **In production** (a "Testing" app's
  refresh token expires after 7 days and uploads stop).
- Vercel, Production scope: add `VITE_DATA_MODE` = `live`. The other 12
  variables are already set; no new secrets are needed. Changing a `VITE_`
  variable needs a redeploy.

## Payload limit

One request per registration: `multipart/form-data` with the registration as
JSON plus the screenshot as raw bytes (no base64). Screenshots are capped at
4 MB (4,194,304 bytes) in the form and on the server. A test builds the
largest possible request (4 MB file, team of 10, maximal text fields): it is
under 4.25 MB, below Vercel's 4.5 MB limit. Anything larger is refused with
a clear "4 MB or smaller" message.

## Admin-only production smoke test (registrations stay closed)

With `liveEnabled` still `false`:

1. Public site: home, a competition page, `/privacy` and `/terms` load; the
   registration page says "Registration is currently closed." and shows no
   payment account. `https://bulcathon.vercel.app/google70049ef99562599d.html`
   shows `google-site-verification: google70049ef99562599d.html`.
2. `/admin/login`: sign in with the organizer account. This proves the
   Firebase web config, Firebase Auth, the Admin SDK key and `ADMIN_UID`.
3. Dashboard → **Check connections**. Expected:
   - `firestore: ok` (a write to `health/check`)
   - `drive: ok (test upload and delete)` (uploads and deletes a tiny
     synthetic image; creates the two private folders the first time)
   - `production deployment: yes`
   - `accepting registrations: no`
4. Settings: change one competition's deadline, save, reload: it persists.
   Change it back.
5. From a signed-out private window, the registration page still says
   "Registration is currently closed."

## Full test registration (registrations stay closed)

Signed in as the organizer, the form accepts **your** submissions while
`liveEnabled` is false. The server verifies your token on each one and saves
it as a **test** registration. Nobody else can submit.

1. Admin dashboard → **Open the registration form** (use this link; it keeps
   your session). An "Organizer test mode" notice appears.
2. Register as a BULC student for an individual competition (e.g. Chess),
   with your own email and phone. Payment: sender name "TEST", transaction ID
   `TEST-0001` and any small JPEG or PNG (the amount due is calculated by the
   website; there is no amount field). **Do not transfer money.**
3. Note the registration ID on the confirmation screen.
4. Admin dashboard: the registration is listed with a **Test** label. Open it
   → **View payment screenshot** → **Approve payment**. Status becomes
   Confirmed.
5. Optional: submit a second test and **Reject** it with a reason.
6. Optional, discount code: Admin → **Discount codes** → create a synthetic
   code (e.g. `TESTCODE`, fixed Rs 100, limit 1). Apply it on the fee summary
   of a new test: subtotal, discount and total are shown. A second test with
   the same code is refused (limit reached). Archive the code afterwards.
7. Optional, Launchpad Live: register a team of 2 (BULC leader): the fee is
   Rs 1,000, teammates are not asked for a university, and the confirmation
   says the pitch deck is submitted separately.
8. Dashboard → **Delete test registrations**. It removes the test records,
   their screenshots in Drive, and their transaction-ID and retry records, so `TEST-0001` can be used again and discount-code uses
   are released. Real registrations are never touched.
9. Firebase console: `config/registration.liveEnabled` is still `false`.

## Emergency shutdown

Any one of these stops new registrations immediately (the server re-reads the
settings inside every submission transaction):

1. **Firebase console**: `config/registration` → `liveEnabled` = `false`. The
   public site shows closed within about 30 seconds.
2. **Admin → Settings**: untick "Accept registrations" (or one
   competition), Save.
3. **Vercel**: Instant Rollback to the previous deployment, or remove
   `VITE_DATA_MODE` and redeploy (the site returns to the demo).

Existing registrations are kept; nothing is deleted by a shutdown.

## Data deletion (D03): within 30 days after the event (by 15 Jan 2027)

Deletion is manual; nothing deletes data automatically.

1. Keep only what an exception requires (open payment disputes, legal
   recordkeeping) and anonymized counts.
2. Firestore: delete `registrations`, `transactions`, `idempotency`, `locks`,
   `rateLimits`, `coupons` and `health`.
3. Google Drive: delete the two private BULCATHON folders, then empty the trash.
4. Record the date and who did it.

## Discount codes

Codes live in Firestore (`coupons/{CODE}`) and are managed only in Admin →
Discount codes: create, edit, enable or disable, archive. Percentage (at most
99 %) or fixed; event-wide or limited to competitions, tiers and fee parts;
optional start, expiry and usage limit. The server prices every submission
again and ignores any discount the browser calculates. A code that would make
a paid registration free is refused (D14). Uses are counted from
registrations: pending and confirmed hold a use; rejected and deleted test
registrations release it. Submissions using the same code run one after the
other inside a Firestore transaction, so a limit cannot be exceeded. No codes
exist until an organizer creates them; the demo's synthetic codes are not
used.

## Launchpad Live and team registrations (owner decisions, 12 Dec 2026)

- Launchpad Live is open: PKR 1,000 per team led by a BULC student, PKR 2,500
  per team led by a student of another university, for teams of 1–4; the fee
  is never multiplied by team size.
- No pitch deck is collected at registration. Every form step, the competition
  page and the confirmation say: "Pitch deck submission is mandatory for
  Launchpad Live. Submission instructions and the deadline will be
  communicated separately by the organizers."
- Every team competition: the team leader's university and fee category apply
  to the whole team. Teammates are not asked for either; the server replaces
  any values sent for them with the leader's. Teams led by a student of
  another university still give each member's CNIC.

## Not in this release (owner decisions, 12 Dec 2026)

- Free sessions: unavailable until official session details are provided.
- DJ Night (final owner rules, 12 Dec 2026): DJ Night is an individual
  ticket. For students of other universities it is included at no extra
  charge with every paid competition, for every registered team member
  including the leader (a team of 4 pays PKR 2,500 and gets 4 passes). For
  BULC students MUN (PKR 1,000) includes it; every other competition offers
  it at PKR 500 per person: individuals choose "Yes, add DJ Night ticket" or
  "No, competition registration only", and a team leader ticks, by name, the
  team members who want to attend (none by default; a BULC team of 4 with 2
  selected pays PKR 1,000 + 1,000 = PKR 2,000). DJ Night only: PKR 500 BULC,
  PKR 1,000 external.
- The server decides every ticket and price, stores each person's ticket on
  the registration (`team.members[].djNight`, and `socialEntitlement` for the
  leader), refuses a paid ticket for someone who already holds one (an
  included pass is never a second charge, and holding a ticket never blocks a
  competition entry) and serializes concurrent purchases per person.
  Admission needs a confirmed (payment-verified) registration; rejected and
  deleted test registrations release their tickets. The DJ Night guest list
  export lists each eligible person once.
- Refunds for competitions the organizers cancel: handled manually by the
  organizing committee.
