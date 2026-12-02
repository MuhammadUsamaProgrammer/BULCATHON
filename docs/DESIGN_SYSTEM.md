# BULCATHON 2026 — Design System ("Festival Editorial")

This is the project's source of truth for visual decisions. Tokens live in
`src/styles/index.css` (`@theme`); category artwork lives in
`src/components/event/art/`. Values are proposed art direction, not official
university brand standards.

## Concept

A university festival microsite with an editorial structure:

- **Paper canvas** for reading — warm off-white, calm, high contrast.
- **Brand ink** (deep navy from the supplied banner) for the header, hero,
  footer and selected feature panels, so the banner sits naturally in the page.
- **One blue action colour** for every primary control.
- **Category colour** (blue, lilac, mint, amber, ink) carried by original
  artwork, never by body text or buttons.
- **Banner accents** (cyan, violet, magenta) used only as small punctuation on
  ink, e.g. the full stops in _Think. Build. Lead._

Registration and admin use the same tokens with calmer, denser layouts and no
event artwork.

## Colour tokens

| Token                                     | Value                                         | Role                                       |
| ----------------------------------------- | --------------------------------------------- | ------------------------------------------ |
| `canvas`                                  | `#F6F5F1`                                     | Page background (paper)                    |
| `surface`                                 | `#FFFFFF`                                     | Cards, forms, menus                        |
| `surface-muted`                           | `#EDECE6`                                     | Alternate sections, fee panels             |
| `surface-sunken`                          | `#E4E2DA`                                     | Tracks, wells                              |
| `ink`                                     | `#15172C`                                     | Headings and primary text                  |
| `ink-secondary`                           | `#484E60`                                     | Body copy                                  |
| `ink-muted`                               | `#5C6272`                                     | Metadata                                   |
| `border`                                  | `#DFDDD5`                                     | Dividers, card edges                       |
| `control-border`                          | `#7A8091`                                     | Input boundaries (≥3:1 on white and paper) |
| `primary`                                 | `#2E61E6`                                     | Primary action fill                        |
| `primary-hover`                           | `#1944B5`                                     | Hover / pressed                            |
| `primary-soft`                            | `#E8EDFD`                                     | Selected surfaces                          |
| `link`                                    | `#2350CC`                                     | Text links on light surfaces               |
| `accent-mark`                             | `#2E61E6`                                     | Small brand marks (cyan inside `on-ink`)   |
| `brand-ink`                               | `#0E1130`                                     | Header, hero, footer, ink panels           |
| `brand-ink-raised`                        | `#1A1E45`                                     | Raised surfaces on ink, gaming artwork     |
| `brand-cyan`                              | `#00D8ED`                                     | Accent on ink only                         |
| `brand-violet`                            | `#5B3FB8`                                     | Demo notices, creative artwork             |
| `brand-violet-light`                      | `#9B7CF0`                                     | Violet accent on ink                       |
| `brand-magenta`                           | `#F414BD`                                     | Accent on ink and in creative artwork only |
| `lilac` / `mint` / `amber`                | `#C6B5F4` / `#9DD8C7` / `#FFB65C`             | Category artwork fills                     |
| `success` / `warning` / `danger` / `info` | `#176B42` / `#8A4B08` / `#B42318` / `#1F5FAD` | Status text, always with a label           |

`on-ink` is a utility that re-points the text, line and surface tokens for dark
brand sections, so shared components (buttons, links, dividers) work on ink
without inverse variants.

### Verified contrast (WCAG 2.2)

| Pair                                 | Ratio                  |
| ------------------------------------ | ---------------------- |
| ink on paper                         | 16.17:1                |
| ink-secondary on paper               | 7.60:1                 |
| ink-muted on paper / muted / white   | 5.59 / 5.15 / 6.10:1   |
| white on primary                     | 5.29:1                 |
| primary button edge on brand ink     | 3.48:1                 |
| link on paper / muted / primary-soft | 6.23 / 5.74 / 5.81:1   |
| ink-secondary (on-ink) on brand ink  | 10.85:1                |
| ink-muted (on-ink) on brand ink      | 7.30:1                 |
| brand cyan on brand ink              | 10.55:1                |
| ink on lilac / mint / amber          | 9.50 / 10.98 / 10.16:1 |
| control border on white / paper      | 3.94 / 3.62:1          |
| status text on its soft fill         | 5.70–6.10:1            |

The automated axe suite (WCAG 2.1 A/AA) runs on every public route in CI.

## Typography

| Role          | Face                    | Size (mobile → desktop)      | Notes                                |
| ------------- | ----------------------- | ---------------------------- | ------------------------------------ |
| Hero display  | Bricolage Grotesque 800 | 52 → 108 px, line-height 0.9 | −0.045em tracking                    |
| Hero tagline  | Bricolage Grotesque 600 | 28 → 42 px                   | Brand-coloured full stops            |
| Section title | Bricolage Grotesque 700 | 32 → 40 px, line-height 1.08 | −0.03em tracking                     |
| Card title    | Bricolage Grotesque 700 | 21 px                        |                                      |
| Lead          | Inter 400               | 17 → 19 px, line-height 1.6  |                                      |
| Body          | Inter 400               | 16 px, line-height 1.55–1.65 |                                      |
| Metadata      | Inter 500               | 13–14 px                     |                                      |
| Figures       | Bricolage Grotesque 800 | 34 → 92 px                   | Tabular numerals for fees and counts |

Both families are OFL-licensed and self-hosted through Fontsource (the test
build's CSP allows same-origin resources only). Bricolage Grotesque uses the
optical-size build, so large headings get the display drawing automatically.
Labels use sentence case; wide-tracked uppercase eyebrows were removed.

## Layout and spacing

- Container: 1344 px max; side padding 20 / 32 / 48 px.
- Spacing scale: 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96, 112 px.
- Section rhythm: 64 px mobile, 96 px desktop; compact spacing inside sections.
- Radii: controls 10 px, cards 14 px, feature panels 24 px, pills only for
  filter chips and status tags.
- Signature shape: the **notch** — an angled corner cut taken from the
  wordmark's bracket corners (`notch` utility). Used on the hero banner frame
  and the eyebrow mark; never on controls.
- Elevation: flat by default; a soft raised shadow on card hover, menus and
  dialogs only. No coloured glow.

## Components (foundations set in R1)

- **Button** — primary solid blue; secondary 1 px outline; ghost; danger on a
  soft fill. 44 / 48 / 52 px heights, 150 ms colour transitions, 1 px press.
- **Card** — white, hairline border; interactive cards darken the border and
  lift 2 px on hover (no scale, no glow).
- **Section heading** — eyebrow (angled mark + sentence-case label), title,
  optional description.
- **Form fields** — persistent labels, white fields with `control-border`, blue
  focus border plus soft outline, selected choice cards in `primary-soft` with
  a 2 px blue edge.
- **Filter chip** — outline pill; selected chip is solid brand ink.
- **Notice** — status-tinted soft fill with an icon and a hidden tone label.
- **Header** — sticky ink bar, 72 px, cyan active marker under the current
  route, solid Register Now.
- **Footer** — single brand-ink block: large wordmark and tagline, venue and
  date, Register Now, then Explore / Societies / Contact groups.

## Artwork system

All artwork is original SVG, decorative (`aria-hidden`), and drawn from one
vocabulary: blocks, circles, angled cuts and sparse linework.

| Category | Fill       | Shapes                          |
| -------- | ---------- | ------------------------------- |
| Tech     | blue       | white, cyan, ink                |
| Creative | lilac      | violet, ink, restrained magenta |
| Business | mint       | ink, deep green, white          |
| Debate   | amber      | ink, white                      |
| Gaming   | raised ink | amber, blue, cyan               |

One metaphor per competition: Cloud Quest — cloud wired to compute nodes;
Data Hackathon — heat-map grid with trend line; Vibe Coding — browser window
with code and cursor; CTF — padlock, pennant and hex targets; Graphic
Designing — layered poster forms with crop marks; Launchpad Live — launch
trajectory over rising foundations; MUN — assembly hemicycle and podium;
Chess — board corner and pawn; Tekken — two angled blocks and an impact burst;
FIFA — pitch centre circle and ball; PUBG Mobile — four-member squad on a map
with one in the scope. These are metaphors, not event facts or game logos.

The supplied banner is always shown intact (16:9, uncropped) and never used as
a page background.

## Motion

- Controls: 150–200 ms colour/border transitions.
- Hero entrance: text rises 14 px over 420 ms with a 60 ms stagger; the poster
  settles over 450 ms; category blocks stagger by 60 ms.
- Card hover: artwork drifts 6 px, card lifts 2 px.
- Everything uses transform/opacity, keeps layout stable and is disabled under
  `prefers-reduced-motion` (verified by an end-to-end test).
- No parallax, scroll snapping, scroll hijacking, marquees or ambient loops.

## Responsive behaviour

- Hero: text and calls to action first on mobile, then the poster; side by side
  from 1024 px, with the poster overlapping the stats band.
- Stats: prize pool full width, then three figures in one row on phones.
- Competitions: 1 / 2 / 3 columns.
- Sessions: stacked panels, side by side from 1024 px.
- Verified with no horizontal overflow at 320, 375, 390, 768, 1024, 1440 and
  1920 px.
