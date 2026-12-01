# BULCATHON 2026 Website — Decisions and Open Questions

This log records technical decisions, confirmed changes to event data and open
questions that need an answer from the organizers. Event facts that are not yet
confirmed stay `null` / unconfirmed in configuration and are shown as
"to be announced" or "coming soon" on the site.

## Repository and workflow

| # | Decision | Date | Status |
|---|---|---|---|
| R1 | Remote: existing owner repository `github.com/MuhammadUsamaProgrammer/BULCATHON` (`origin`, HTTPS). Visibility is **public** as created by the owner; not changed. | 2026-12-01 | Confirmed |
| R2 | Commit identity: the owner's existing Git identity, whose email is linked to the authenticated GitHub account. No local overrides required. | 2026-12-01 | Confirmed |
| R3 | Branches: `main` holds reviewed, stable code. Phase 1 work happens on `phase/1-frontend`; `phase/2-firebase` is created only after Phase 1 approval. Phases merge to `main` via pull request after owner review. | 2026-12-01 | Proposed default |
| R4 | Commits follow Conventional Commits. Every numbered step ends with a verified checkpoint commit pushed to `origin`. | 2026-12-01 | Confirmed |
| R5 | Line endings normalized to LF via `.gitattributes`. | 2026-12-01 | Confirmed |

## Open questions for the organizers

| # | Question | Current handling |
|---|---|---|
| Q1 | Three voice notes (30 Nov, 8:04, 8:05 and 8:06 AM) accompanied the brief but are not transcribed. Do they contain requirements beyond the written brief? | Build from the written brief; merge any extra requirements before the affected step. |
| Q2 | Confirmed event date, start time and registration deadline. | "Date to be announced"; countdown hidden; no deadline set. |
| Q3 | Data Hackathon and Graphic Designing details. | "Details coming soon". |
| Q4 | Professors' Panel and TEDTalk speakers. | "Speakers to be announced". |
| Q5 | Launchpad Live judges. | "To be announced". |
| Q6 | Run-of-show, rooms and final clash groups. | All 11 paid competitions in one clash group. |
| Q7 | Payment methods, account details and refund policy. | No real payment instructions; refund policy TBC; live payment blocked. |
| Q8 | Official event logo, brand colours, society logos, descriptions and links. | Supplied banner, approximate design tokens, neutral placeholders. |
| Q9 | Event email, WhatsApp number and Instagram links. | "Coming soon"; no placeholder links. |
| Q10 | Is RIZQ Little Stars confirmed? | Hidden on public pages until confirmed; never publicly registrable. |
| Q11 | Do outsider teams (PUBG Mobile, Launchpad Live) get a social ticket for every member? How are mixed BULC/outsider teams charged? | Base team rates shown; coverage and mixed-team totals flagged as unresolved, not guessed. |
| Q12 | Does the BULC Rs 500 social add-on for team formats cover the captain only or each member? | Unresolved-policy notice; no total invented. |
| Q13 | Is the outsider student ID upload required, and how long is it retained? | Optional field. |
| Q14 | Gaming handles; MUN prior experience and portfolio preference — required or optional? | Optional suggested fields. |
| Q15 | Do the free sessions need sign-up? | Informational "Free Entry"; no registration form. |
| Q16 | Payment reference reuse, late payments, rejection/resubmission and seat-hold expiry. | Proposed: pending and confirmed entries hold seats and clash locks; rejection releases them; no auto-expiry. |
| Q17 | Duplicate social tickets across entries. | Obvious duplicates prevented; unresolved cases flagged. |
| Q18 | Admin roles and society permissions, email provider, upload limits (proposed 5 MB), privacy and retention. | To confirm before Phase 2 production. |

## Confirmed changes to event data

None yet. The written brief dated 30 Nov 2026 is the current source of truth.
