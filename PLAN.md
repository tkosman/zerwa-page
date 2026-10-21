# Zerwa — one-page redesign

A Neutomni-style redesign of zerwa.pl: one long page, minimalist, with a single
leading color. Static HTML, CSS and JS, with no build step.

## Design system
- **One leading color:** Zerwa teal `#006273`, taken from zerwa.pl's CSS. Everything else
  is ink `#111`, paper `#f4f2ee` and greys. The teal marks accents, the live "open now"
  dot, progress lines and the full-bleed contact section.
- **Type:** Space Grotesk for display and body, and JetBrains Mono for small technical
  labels (`[ 01 ]`, `ZRW/WST.01`, `FAQ.md`). Both cover Polish diacritics.
- **Neutomni motifs, carried over:** a status badge with live local time, a "formula" line,
  numbered sections, a marquee ticker, ticket price cards with a perforated "tear here"
  line, an FAQ styled as a markdown file and a draggable strip ("< PRZECIĄGNIJ >").

## Sections (in scroll order)
| # | Section | Content source | Scroll behaviour |
|---|---------|----------------|------------------|
| — | Nav | logo, anchors, "Otwarte / Zamknięte" badge computed from hours | hides on scroll down, shows on scroll up |
| 00 | Hero | "Wpadnij na wspin.", live open/next-intro line, "Wytrzymasz?" dead-hang game (hold the drifting hold; slip = "ZERWA!") | draggable holds |
| — | Ticker | 13 m · 150+ dróg · 300 m² · 40+ stanowisk … | CSS marquee |
| 01 | Manifest | short statement | words light up as the line scrolls past |
| 02 | Strefy | rope, bouldering, kids and training zones (real copy) | sticky horizontal scroll on desktop, stacked on mobile |
| 03 | Jak zacząć | 4 steps: just come → rent gear → ZACZNIJ OD ZERwA → KURS ABC | teal progress line fills |
| 04 | Cennik | 3 tickets (entry, 8-entry pass, gear) + full price list in `<details>` | cards fade up |
| 05 | Wydarzenia | Kurs ABC 4.11, UP!Games 14–15.11, Rezerwa Mocy 11–12.12, sections 26/27 | hovering a row shows its image |
| 06 | Kawiarnia | coffee, cakes, craft beer | drag gallery |
| 07 | FAQ.md | no booking needed, minors, gear, time limit, sports cards | accordion |
| 08 | Kontakt | address, hours (today highlighted), phone, e-mail, trams, socials | full teal section |

## Interactive features (v2, `features.js`)
| Feature | Where | Data |
|---|---|---|
| Altimeter: scrolling the page = climbing 13 m; section holds on the rail jump to sections; "TOP!" toast at the bottom | fixed, right edge (≥1240 px) | wall height |
| Draggable climbing holds with mouse parallax | hero | — |
| "Wytrzymasz?" dead hang: keep the pointer on a hold that drifts harder over time; tiers, best score in localStorage | hero | — |
| Live countdown to the next "Zacznij od ZERwA" + .ics download | Jak zacząć | Wed 19:00, Sat 15:00 (Warsaw time) |
| First-visit planner → itemised receipt (when, where, what to bring, cost) | Pierwsza wizyta | price list |
| Pass calculator: cheapest mix of passes and single entries, yearly savings, tips | Cennik | price list |
| Rezerwa Mocy feature card with days-to-go + .ics | Wydarzenia | 11–12.12.2026 |
| Grade converter (French/UIAA/USA, Font/V) + 12 flip cards of climbing slang | Mów jak wspinacz | standard conversion tables (approximate) |

## One section per screen (v3)
- Every section is a `.panel` that fills the screen. On desktop (≥ 901 px wide, ≥ 560 px tall)
  the page uses `scroll-snap-type: y mandatory` + `scroll-snap-stop: always`: each scroll
  gesture stops on the next section, and the sideways "Strefy" track stops on every card.
- Too-tall sections were split: Cennik → tickets | calculator + full price list;
  Wydarzenia → Rezerwa Mocy | calendar list. A compact mode kicks in below 760 px of height.
- Checked to fit at 1280×640, 1366×660, 1440×788 and 1920×960. Phones scroll normally.

## Files
- `index.html`: markup and content (Polish)
- `styles.css`: tokens, layout and components
- `main.js`: open-now badge, reveals, scroll-linked effects, drag strip and hours highlight
- `assets/img/`: Zerwa's logo and photos from zerwa.pl, resized to ≤1800 px

## Accessibility and performance
- `prefers-reduced-motion` turns off the marquee, parallax and horizontal scroll.
- Images below the fold use `loading="lazy"`. Everything is semantic HTML and usable
  without JS (content is visible by default; JS only adds motion).
- Responsive down to 360 px.

## Run
`python3 -m http.server 8080` in this folder, then open http://localhost:8080

## Subpages (v4)
- The homepage stays a one-screen-per-section showcase; details live on calm subpages
  (`sub.css`: same tokens, no snapping, sticky key-facts card, Event JSON-LD for search).
- `python3 tools/build.py` regenerates every subpage; the output is committed, so serving
  still needs no build.
  - Events: `content/events.json` → `wydarzenia/index.html` (list + archive) and
    `wydarzenia/<slug>/index.html`. Homepage event teasers are edited by hand.
  - Team: `content/team.json` → `zespol/index.html` (portrait grid, bio in a dialog) and the
    portrait strip on the homepage between `<!-- team:start -->` and `<!-- team:end -->`.
    Photos: `assets/img/team/<slug>.jpg` (600×900).
  - Kids: `content/dzieci.json` → `dzieci/index.html` (four tiles) and `dzieci/<slug>/`
    (sekcje with a filterable timetable, urodziny, szkoły, ferie), plus the four tiles on
    the homepage between `<!-- kids:start -->` and `<!-- kids:end -->`. Photos in
    `assets/img/dzieci/`. Free places in the timetable are a snapshot (21.10.2026).
  - Documents: `content/documents.json` → `dokumenty/index.html`. PDFs stay hosted on
    zerwa.pl; the homepage links them from the FAQ, the price-list note, the visit
    planner (for kids) and the footer.
- Next candidates: `/dorosli/` (sekcje, dla firm, trening ogólnorozwojowy), `/cennik/`.
