# Visto redesign: design

Status: **approved 2026-12-31**. The mockup stays out of Git: it shows real library data.
Source: the owner's Notion page "Unslop UI: prompt e suggerimenti". Six reviews, one per section, merged here.

## Intent

Rethink the UI from scratch so it stops looking generic and answers one question fast: what do I watch next?

**Goals**
- Home shows the next episode, one tap to mark it, and then ends.
- Every colour, border and number means one thing.
- 351 shows are usable on a phone. Today "Le mie serie" is 69,354 px tall and home is 14,045 px.

**Non-goals:** light mode, new data sources, social features, changes to the importer or TMDB client.
**Failure looks like:** pretty, but check-in is slower than today, or an existing feature can no longer be found.

## Approaches

1. **Polish what exists**: fix contrast, spacing, labels. Cheapest, but keeps the endless pages and the card grid.
2. **Quiet utility**: plain rows everywhere, no artwork. Fast, but has no character.
3. **Chosen: "Il prossimo episodio"**: artwork lights the pages about one title; the library is quiet, dense and bottle green.
   Costs the most work, and touches every screen.

## The three ideas

**1. One accent, one meaning.** Pink means "the next thing to watch": the check-in button and the next-episode mark. Never
nav, links, charts, dates, stars, focus or decoration. Seen is chalk.

**2. Il cofanetto (the box set)** replaces every progress bar. Each season is a box as wide as its episode count: solid = seen,
hollow = missing, baseline only = not aired, pink mark = next. It shows *where* the gap is. One Piece reads "99%" today;
really it is one skipped episode (S15 E590) plus the last 13.

**3. Each title lights its own page.** The backdrop is sharp at the top, then a blurred copy under a dark neutral veil lights the
page. Text sits mostly below the picture. Only home, show and movie pages use this.

## Tokens

| Token | Value | Use |
|---|---|---|
| canvas / surface / raised | `#0B251C` / `#143026` / `#1E3E32` | library, lists, desktop columns |
| veil / nav on artwork | `#0D100F` at 76% / `#141816` | pages with artwork |
| ink / muted | `#E8EDE1` / `#ADC0B3` | the only two text colours |
| edge / line | `#7B968B` / `#325246` | control outlines / decorative dividers |
| accent / press / accent-ink | `#FE86C3` / `#E96CAD` / `#0B251C` | see idea 1 |
| danger | `#F98662` | errors and destructive actions, always with words |

- **Type:** Archivo (variable width). 14/20, 16/24, 20/24, 28/32, 72/72; weights 500 and 700; nav labels 12/16. No uppercase labels.
- **Spacing:** 4, 8, 12, 16, 24, 32, 48. Phone gutter 24. Rows at least 64. Touch targets at least 44.
- **Radius:** 4 thumbnails and boxes, 12 buttons and panels, full for chips and rings.
- **Borders:** only on things you can touch. No bordered cards, no header rule.
- **Shadows:** only on menus, sheets and toasts.
- **Focus:** 2px ink ring, 2px offset, on every link and control.
- **Motion:** under 300ms. Check-in fills the box and moves the pink mark (240ms). Nothing animates in lists or nav.
  Reduced motion keeps fades.

Measured: muted text over the blurred, veiled artwork is at least 4.74:1 on 253 real backdrops. On green, muted is at least 6.13:1.

## Screens

**Navigation.** Phone: five labelled tabs on an opaque bar (Guarda, Uscite, Serie, Film, Cerca). Statistiche and Impostazioni are rows at
the end of Guarda. Desktop: left rail with all seven. Show pages keep Serie active, movie pages keep Film active.

**Guarda.** Hero with the next episode and "Segna come visto". Then the other four current shows as rows with an empty ring. Then
"Riprendi": *Lasciate a metà* (38) and *Mai iniziate* (71), each opening its own list. "Sorprendimi" swaps the hero.
Order is frozen until the next visit, so rows do not move under the thumb after a check-in.

**Serie.** One status at a time, chips with counts, remembered across Back. Shows with episodes left are rows with a box-set
strip; "In pari" and "Finite" are a poster wall. Filters and sort open as bottom sheets. Status is changed on the show page.
Desktop: list on the left, show on the right, same URLs as today.

**Show.** Time left as the big number, "Segna S15 E590", then Stato / Voto / Visti, then season boxes acting as the season picker.
Unseen episodes first, seen ones folded. Nothing left: "In pari", plus the next air date if known.

**Movie.** Runtime as the big number, or the date once seen. Button above the plot.

**Uscite.** One row per show per day ("S2 E1-8, 8 episodi"), the date written once, distance in words.

**Statistiche.** Total time; "Lo scaffale", poster spines as wide as the hours watched; a 24-month chart with readable labels; a plain list.
"Serie finite: 2" is removed: 199 ended shows are fully seen, so it misleads.

**Film, Cerca, Impostazioni, import.** Same tokens and controls, same features.

## Behaviour fixes included

- "Segna tutte come viste" marks every aired regular episode and sets the show to Finite in one tap, with no confirmation or undo
  (`src/lib/library.ts:213`). It moves to an overflow menu and asks first, naming the count and the status change.
- Marking a season also asks first.
- Check-in gets an "Annulla" toast. Episodes already have `DELETE /api/checkin`; movies need the same.
- A show displays one status. Today it can say "In pari" and "In visione" together.
- The unseen check is an empty ring; today it is a grey disc with a tick and looks done.
- "+" on a seen episode becomes a repeat icon, "Rivisto". The film button "Guarda di nuovo" becomes "Segna un'altra visione".
- Favourite becomes a heart; the star means rating only. A rating can be removed.
- Fully watched shows no longer open on "Speciali".
- Opening "Genere" no longer widens the page on a phone (422 px on a 390 px screen).

## Data changes (small, no schema change)

- Per-season seen / missing / unaired runs, read-only, from `watch-next.ts`.
- Undo a movie check-in; clear a rating.
- `runtime` in the check-in response; a higher top-shows limit in `stats.ts`.

## Decision log

| Decision | Chosen | Rejected, and why |
|---|---|---|
| Accent | Pink | Amber: sits in the most crowded poster colours (24% of vivid pixels in 23 posters, pink 1.5%) |
| Canvas | Bottle green | Charcoal: tested side by side, looks like any dark app |
| Veil on artwork | Neutral | Green: tested, turns red artwork olive |
| Tabs | Five, Serie and Film apart | Four with "Libreria": one more tap to reach films |
| Statistiche, Impostazioni on phone | End of Guarda | An "Altro" tab: names nothing |
| Unseen mark | Empty ring | Outlined tick: still looks done |
| Big number on Guarda | Episode | Time left: less useful on the sofa; used on the show page |
| Box fill | Chalk | Season posters: season numbers become unreadable |
| Status hues | Icon plus word | Seven colours: compete with posters and the accent |
| Status menu on 351 cards | Moved to the show page | Kept: costs one extra tap, removes 351 controls |
| Filters | Bottom sheets | Row of dropdowns: causes today's overflow |
| Icons | Existing set, stroke evened out | lucide-react: a new dependency for a small set |
| Typeface | Archivo | Inter: generic; long Italian titles also fit better in narrow Archivo |
| Light mode | No | Doubles every artwork check for one user |

Added while building:

| Decision | Chosen | Rejected, and why |
|---|---|---|
| Check-in ring in the Serie list | Kept on "In visione" and "Da iniziare" | The mockup's plain rows: would lose today's one-tap check-in |
| "Visto 2 giorni fa" on Guarda | Removed | Kept: does not help decide what to watch; "Ultime viste" still sorts by it |
| Adding a show | One sheet, "Quando la guardi?" | Two buttons per card: twice the controls, for one tap less |
| Plot on the show page | First if nothing is seen yet, else after the episodes | Always first: pushes the episodes down in shows you already know |
| Platform filter | Logo tiles, most used first | Logo and name: pushes the genres far down |
| Season premieres in Uscite | "S2 E1–8, nuova stagione" | Adding the count or title: cut off on phones |
| Shelf spines under 44px | Allowed, hidden from screen readers | Wider spines: lose the proportion; the list below has the same links |
| Double taps | A check-in stays pending 300 ms | No wait: the second tap marked the following episode |
| Caught-up show on Guarda | The next in the queue joins at the end | Shrinking list: ended in "Sei in pari" with 100 shows left |

## Build order

Each step leaves a working app, with the full test suite, typecheck and build green.

1. Tokens, type, primitives, navigation.
2. Box set: tested season data, then the strip.
3. Guarda, with undo.
4. Show and movie pages, with the bulk-marking fix.
5. Serie and Film on phone, then the desktop split view.
6. Uscite, Statistiche, Cerca, Impostazioni.
7. Accessibility, long titles, missing artwork, real iPhone check.

## Not tested yet

Safari and a real iPhone (blur performance, browser bars), a screen reader, and a real TV Time import through the restyled wizard.
