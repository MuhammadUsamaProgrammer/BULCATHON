# Live registration: launch runbook

Real registration needs **two** separate switches, both off by default:

1. **Live build**: Vercel env `VITE_DATA_MODE=live` (Production). Without it the
   site is the demo and never shows the payment account.
2. **Accepting submissions**: Firestore document `config/registration`, field
   `liveEnabled: true`, set by hand in the Firebase console. No API or admin
   screen can set it. While it is false, the live site shows registration as
   not yet open and the server refuses every submission.

Do not set `liveEnabled` until every gate below is ticked and the project owner
has explicitly authorized opening.

## Gates

- [ ] CI green on the branch being deployed (unit, emulator integration, e2e).
- [ ] Production credentials verified with the health check (below).
- [ ] Payment account confirmed (done 12 Dec 2026: ABL, MUHAMMAD SHAH ZAMAN).
- [ ] Organizer approval confirmed.
- [ ] Owner explicitly authorizes opening registrations.

## One-time setup (Firebase console, project `bulcathon-2026`)

1. **Firestore**: create the database (Native mode) if it doesn't exist yet;
   note its location.
2. **Rules**: publish `firestore.rules` (deny all client access), either by
   pasting it into Firestore → Rules or with `firebase deploy --only
firestore:rules --project bulcathon-2026`.
3. **Authentication**: enable Email/Password; create the organizer account;
   its UID is the `ADMIN_UID` value in Vercel.
4. **Authorized domains**: make sure `bulcathon.vercel.app` is listed.
5. Optional: a TTL policy on collection group `rateLimits`, field `expiresAt`,
   so old rate-limit counters are deleted automatically.

## Vercel (Production scope)

Already set: `VITE_FIREBASE_*` (5), `FIREBASE_PROJECT_ID`,
`FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `ADMIN_UID`.
Add: `VITE_DATA_MODE=live`. No other variables are needed.

The Google OAuth app must be **In production** (not "Testing"), or the
refresh token expires after 7 days and screenshot uploads stop.

## Verify credentials after deploying

1. Open `/admin/login` and sign in with the organizer account. Success proves
   the Firebase web config, Firebase Auth, the Admin SDK key and `ADMIN_UID`.
2. On the admin dashboard press **Check connections**. It must report
   `firestore: ok`, `drive: ok` and `production deployment: yes`. The first
   check also creates the two private Drive folders.
3. Synthetic end-to-end test: set `liveEnabled: true` briefly, submit one
   registration with obviously synthetic details (name "TEST — delete",
   transaction ID `TEST-0001`), check it appears in the admin with its
   screenshot, then set `liveEnabled: false` again and delete the test data:
   the `registrations`, `transactions`, `idempotency` and `locks` documents it
   created, and its screenshot in the Drive folder "BULCATHON 2026 - Payment
   screenshots (private)".

## Data deletion (D03): within 30 days after the event (by 15 Jan 2027)

Deletion is manual; nothing deletes data automatically.

1. Export what the organizers must keep (anonymized counts only, plus records
   needed for open payment disputes or legal recordkeeping).
2. In Firestore delete the collections `registrations`, `transactions`,
   `idempotency`, `locks` and `rateLimits` (keep any documents covered by an
   exception, and note why).
3. In Google Drive delete the two private BULCATHON folders, then empty the
   Drive trash.
4. Record the date and who did it.

## Not in this release

- Discount codes (P1): the live server refuses codes; the admin coupon screen
  reports that codes are not available yet.
- Launchpad Live (pitch deck upload): closed in live mode until a direct
  upload to Drive is built, because decks exceed Vercel's 4.5 MB request limit.
  The pitch deck requirement is unchanged.
- Free sessions without payment: no free sessions are defined in the event
  content yet; the fields and session list are needed first.
