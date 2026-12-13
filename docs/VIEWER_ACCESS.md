# Read-only viewer access

The organizer console has two roles.

- **Super admin**: the account whose Firebase UID is `ADMIN_UID` (unchanged).
  It has full access.
- **Viewer**: a read-only account for committee members. Any number of
  viewers can exist, each with their own account.

The server decides the role on every request. It verifies the Firebase ID
token, refuses revoked tokens and disabled accounts, and reads the viewer
role from the account's custom claim `bulcathonRole: "viewer"` as it is now
(not as it was when the token was issued). Nothing the browser sends can set
or change a role. Firestore client rules stay deny-all.

## Permissions

| Action                                                | Super admin | Viewer                                   |
| ----------------------------------------------------- | ----------- | ---------------------------------------- |
| Dashboard statistics, per-competition counts          | Yes         | Yes                                      |
| Registration list: search, filter, sort               | Yes         | Yes                                      |
| Registration details, team details, statuses, history | Yes         | Yes (masked)                             |
| DJ Night guest list on screen                         | Yes         | Yes (masked)                             |
| Email, phone                                          | Full        | Masked (`ay•••@gmail.com`, `••• •••567`) |
| CNIC, enrollment number                               | Full        | Masked (last 4 / last 3 only)            |
| Sender name, transaction ID                           | Full        | Masked (`A•••`, `•••5432`)               |
| Payment screenshots                                   | Yes         | No (403)                                 |
| Approve or reject payments                            | Yes         | No (403)                                 |
| CSV exports                                           | Yes         | No                                       |
| Discount codes (view, create, edit, disable, archive) | Yes         | No (403)                                 |
| Settings, deadlines, capacity, registration on/off    | Yes         | No (403)                                 |
| System check (diagnostics)                            | Yes         | No (403)                                 |
| Grant or remove viewer access                         | Yes         | No (403)                                 |

Masking happens on the server: a viewer's browser never receives the full
values. Exports are built in the browser from that masked data, and are also
switched off for viewers. Any admin API route not listed as viewer-readable
(`/api/admin/session`, `/api/admin/registrations`,
`/api/admin/dj-night-guests`) is super-admin-only by default.

## Adding a viewer

1. **Create the account.** Firebase console → project → **Authentication** →
   **Users** → **Add user**. Enter the committee member's email and a strong
   temporary password. Share the password with them privately (in person or
   by phone, not in a group chat), and ask them to keep it to themselves.
2. **Grant read-only access.** Sign in at `/admin/login` as the super admin →
   **Settings** → **Read-only viewers** → enter the same email → **Grant
   read-only access**. The viewer appears in the list.
3. The viewer signs in at `/admin/login` with that email and password. The
   header shows **Read-only access**.

Repeat for each person. Each viewer has their own account, so access can be
removed one person at a time.

## Removing a viewer

Settings → **Read-only viewers** → **Remove access** next to the account.
The role is removed and the account is signed out everywhere. Its next
request is refused, even with an unexpired token. To block an account
completely, also **Disable** or **Delete** it in Firebase console →
Authentication → Users. A disabled account is refused immediately as well.

## Notes

- Do not create viewers through any self-service page: there is none, and
  public sign-up grants nothing. An account without the claim (or with any
  other claim value) is refused with 401. To be thorough, turn off
  self-service sign-up in Firebase console → Authentication → Settings →
  **User actions** → untick **Enable create (sign-up)**. The organizer area
  only uses accounts you add there yourself.
- The super admin account cannot be made a viewer or have its access removed
  from this screen.
- Credentials never go into the source code, environment files or chat.
