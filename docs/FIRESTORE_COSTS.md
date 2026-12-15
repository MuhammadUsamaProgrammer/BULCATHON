# Firestore reads, caching and cost monitoring

Written for the organizers who run the live site and its Firebase project
(`bulcathon-2026`, Blaze plan).

## What reads the database, and when

| Request                                | When it runs                                                                        | Estimated reads                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `GET /api/public/config`               | Once per page load, served from Vercel's CDN most of the time                       | 0 on a cache hit; on a miss, 1 (config) + 2 per seat-capped competition (count aggregations) |
| `POST /api/registrations/check`        | "Next" on the competition or DJ Night step                                          | about 3: rate-limit counter, config, people with the same email or phone                     |
| `POST /api/coupons/preview`            | Applying a discount code                                                            | about 3 + registrations already using that code                                              |
| `POST /api/registrations`              | Each submission                                                                     | about 15–20, whatever the number of registrations                                            |
| `GET /api/admin/registrations`         | An organizer's first dashboard load in a browser tab                                | 1 per registration                                                                           |
| `GET /api/admin/registrations?since=…` | **Refresh**, exports, and a screen opened more than a minute after the last refresh | 2 + registrations created or changed since then                                              |
| `GET /api/admin/dj-night-guests`       | Viewers only, when they open the guest list                                         | 1 per confirmed registration (the super admin's list is built in the browser)                |
| `GET /api/admin/coupons`               | Opening Discount codes                                                              | coupons + registrations that used a code + 1                                                 |
| `PUT /api/admin/settings`              | Saving settings                                                                     | about 4                                                                                      |

Count aggregations bill one read per 1,000 matching index entries, with a
minimum of one. A query that returns nothing also bills one read.

## Caches

- **Public configuration:** Vercel's CDN keeps it for 20 seconds and may
  serve it for another 20 seconds while it fetches a fresh copy. Each server
  instance also keeps its last answer for 20 seconds. After a submission,
  a payment decision or a settings change, the instance that handled it
  forgets its copy at once. Other copies expire on their own, so the public
  pages can lag by up to about a minute. **Registration itself is never
  decided from a cache:** every submission reads the settings and the seat
  holds again inside its database transaction.
- **Organizer dashboard:** registrations load once per browser tab, then
  only changes are fetched. Nothing polls, and a hidden tab never refreshes.
  The dashboard shows when it was last refreshed. Authenticated answers are
  sent with `Cache-Control: no-store` and are never cached by the CDN.

## Watching usage

1. **Actual billed usage:** Firebase console → Firestore → _Usage_. This is
   the source of truth. The figures below are the application's estimates.
2. **Per-request estimates:** Vercel → project → _Logs_. Every API request
   writes one JSON line such as

   ```json
   {
     "t": "api",
     "route": "/api/public/config",
     "method": "GET",
     "status": 200,
     "ms": 41,
     "reads": 3,
     "writes": 0,
     "cache": "miss"
   }
   ```

   Filter on `"t":"api"` to see the routes, statuses, `reads`, `writes`,
   `cache` (`hit`, `miss` or `shared`), `rateLimited` and `quotaExhausted`.
   The lines contain no names, emails, phone numbers, CNICs, IDs, tokens or
   IP addresses. Requests the CDN answers never reach the function, so they
   have no line and cost no reads.

3. **Quota problems:** search the logs for `quotaExhausted` or
   `RESOURCE_EXHAUSTED`. The API then answers 503 with `Retry-After: 60`,
   and the browser does not retry at once.

The estimates can be lower than the bill: a transaction that retries reads
again, and Firestore can bill index entries that a query scans.

## Billing alerts (Google Cloud)

1. Open <https://console.cloud.google.com/billing>, choose the billing
   account linked to `bulcathon-2026`, then **Budgets & alerts → Create
   budget**.
2. Scope it to the project `bulcathon-2026` and set a small monthly amount
   (for example USD 5).
3. Keep the default alert thresholds (50%, 90%, 100%) and add an alert on
   _forecasted_ spend. Email alerts go to billing administrators.

A budget only alerts; it does not stop spending. Firestore pricing (reads per
100,000 beyond the free 50,000 a day) is listed at
<https://cloud.google.com/firestore/pricing>.

## Abuse limits

Per network address and hour: 40 submissions and 150 checks or code previews
(sized for a whole campus behind one Wi-Fi address). Each server instance
counts in memory first, so a flood is turned away before the database is
touched. A shared Firestore counter is the limit across instances. Above the
limit the API answers 503 with `Retry-After`.
