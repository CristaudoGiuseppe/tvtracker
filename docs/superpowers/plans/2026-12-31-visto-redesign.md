# Visto Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Visto's interface around the next episode, with box-set progress and artwork-lit pages.

**Architecture:** The data layer gains a few read-only fields and two undo paths. A shared foundation (tokens, primitives, navigation)
replaces today's; screens are then rebuilt on top of it. Serie and show pages share one route-group layout so the desktop list keeps its place.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind 4 `@theme`, better-sqlite3 + drizzle, vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-31-visto-redesign-design.md`

## Global Constraints

- Tokens, type sizes, spacing, radii and motion exactly as in the spec's Tokens section.
- `accent` only on: the one primary check-in button per screen, and the next-episode mark. Seen is `ink`.
- Two text colours: `ink`, `muted`. No uppercase labels, no bordered cards, no header rule, no "—" or " · " between metadata; use a comma or a new line.
- Touch targets at least 44px. Rows at least 64px. Inputs at least 16px text. Nothing widens the page at 320, 390, 768, 1024, 1440.
- Every interactive element has the global focus ring. Never disable a check-in visually while it saves.
- UI copy Italian, code and comments English. API routes stay thin; user data changes only in `src/lib/library.ts`.
- Real data is never written: verify against a copy (see `.claude/skills/verify/SKILL.md`).
- No commits until the owner asks.

## Review Focus

1. A show or film with no backdrop, no poster or no episodes: page renders on plain canvas, no broken image, no empty big number.
2. Checking in the last available episode, then "Annulla": the row comes back with the right episode.
3. Undo on a rewatched film: removes only the last viewing, the film stays seen; undo on the only viewing returns it to "Da vedere".
4. A 60-character title or episode name: truncates or wraps, never pushes the button off screen.
5. An empty library: every page still explains what to do next.

---

### Task 1: Data

**Files:** Modify `src/lib/season-progress.ts`, `src/lib/watch-next.ts`, `src/lib/library.ts`, `src/lib/stats.ts`, `src/app/api/checkin/route.ts`, `src/app/api/rate/route.ts`. Test `tests/season-progress.test.ts`, `tests/watch-next.test.ts`, `tests/library.test.ts`, `tests/api.test.ts`.

**Produces:**
- `type SeasonCells = { seasonNumber: number; cells: string }`: one char per episode in order, `s` seen, `m` aired and missing, `u` unaired or undated. A seen episode is `s` even if undated.
- `seasonCells(eps: { seasonNumber; episodeNumber; airDate; watched }[], today: string): SeasonCells[]`: season 0 excluded, ascending.
- `minutesLeft(eps: { seasonNumber; airDate; watched; runtime }[], today: string, fallback: number): number`: season 0 excluded.
- `ShowProgress.seasons: SeasonCells[]`, and the same field on `WatchNextItem.progress`.
- `uncheckMovie(tmdbId: number): void`: deletes the highest `rewatchIndex`; with none left, state becomes `watchlist`.
- `unrate(kind, targetId): void`.
- `POST /api/checkin` `next.runtime`, `progress.seasons`; `DELETE /api/checkin` accepts `{episodeId}` or `{movieId}`, exactly one, else 400; `DELETE /api/rate {kind, targetId}`.
- `TOP_SHOWS_LIMIT = 40`.

- [ ] Failing tests: `seasonCells` gives `[{1,'sms'},{2,'mu'}]` for a skipped episode plus an unaired one, drops season 0, sorts unsorted input; `minutesLeft` uses the fallback for null runtime; both `uncheckMovie` cases of Review Focus 3; `unrate` removes the row and is a no-op when absent; the API cases above.
- [ ] Implement, full suite and `npx tsc --noEmit` green.

### Task 2: Foundation

**Files:** Rewrite `src/app/globals.css`, `src/app/layout.tsx`, `src/components/ui.tsx`, `src/components/nav.tsx`, `src/components/toast.tsx`, `src/components/icons.tsx`, `src/app/icon.svg`. Create `src/components/season-strip.tsx`, `src/components/art.tsx`, `src/components/sheet.tsx`, `src/lib/client.ts`, `src/app/apple-icon.png`.

**Produces** (used by every later task):
- `ui.tsx`: `cn`, `Page`, `Button({variant: 'accent'|'primary'|'secondary'|'ghost'|'danger', size: 'md'|'lg'})` (44 / 56px; `accent` is for the check-in only, `primary` is an ink fill), `IconButton({label})`, `CheckRing({checked,onToggle,label})`, `Poster({path,alt,size,className,priority})`, `Thumb({path})` 36x54, `BigFact({parts: {value,unit,lead?}[]})`, `PageTitle({title,action})`, `EmptyState`, `Skeleton`, `StatusLabel({status: LibraryGroup})`, `STATUS_LABELS`.
- `season-strip.tsx`: `SeasonStrip({seasons})`, `firstMissing(seasons): {seasonNumber,index}|null`.
- `art.tsx`: `ArtPage({backdropPath,posterPath,children})`: sharp hero, blurred veil, plain canvas when both are null.
- `sheet.tsx`: `Sheet({open,onClose,title,children})` on native `<dialog>`; `SheetOption({selected,onSelect,children})`; `ConfirmSheet({open,onClose,title,body,confirmLabel,onConfirm})`.
- `toast.tsx`: `toast(message, {variant?, action?: {label,onClick}})`; 4s, 8s with an action.
- `client.ts`: `send(url, method, body): Promise<any>` throwing on non-2xx.

- [ ] Build; the test for `firstMissing` returns the first `m` across seasons, null when none.

### Task 3: Guarda

**Files:** `src/app/page.tsx`, `src/components/watch-next-home.tsx`; delete `src/components/watch-next-card.tsx`. Hero, four rows, "Riprendi" links to `/shows?status=watching` and `/shows?status=to_start`, Statistiche and Impostazioni rows (hidden from `lg`). Order fixed for the visit. Sorprendimi swaps the hero.

### Task 4: Show and movie pages

**Files:** `src/app/(library)/show/[id]/page.tsx` (moved), `src/components/show-detail-header.tsx`, `season-tabs.tsx`, `episode-row.tsx`, `status-menu.tsx`, `add-show-intent.tsx`, `providers-row.tsx`, `src/app/movie/[id]/page.tsx`, `movie-detail-controls.tsx`. Create `src/components/rating.tsx`, shared by both. Season boxes pick the season; bulk marking asks first; rating can be removed.

### Task 5: Serie and Film

**Files:** Create `src/app/(library)/layout.tsx`, `src/components/library-pane.tsx`; move `src/app/shows/page.tsx` into the group; delete `show-grid.tsx`, `library-toolbar.tsx`; rewrite `movies-library.tsx`, `src/app/movies/page.tsx`. Status lives in `?status=`; sort and filters stay in the `view.myshows` setting. Rows for `watching`, `to_start`, `paused`, `for_later`, `stopped` (ring on the first two); poster wall for `up_to_date`, `finished`. 60 at a time, "Mostra altre N". Desktop: full width on `/shows`, 384px beside an open show.

### Task 6: Uscite, Statistiche, Cerca, Impostazioni

**Files:** `src/app/upcoming/page.tsx`, `src/app/stats/page.tsx`, `src/components/stats-charts.tsx`, `src/app/explore/page.tsx`, `src/components/search-box.tsx`, `src/app/settings/page.tsx`, `src/components/import-wizard.tsx`. Create `src/lib/upcoming-groups.ts` with `groupUpcoming(items): { date: string; rows: { show; seasonNumber; from; to; count; name; isSeasonPremiere }[] }[]`: consecutive episodes of one season on one day merge; a gap or another season starts a new row. Tested.

### Task 7: Verify

- [ ] Full suite, typecheck, `npx next build`.
- [ ] Drive a copy of the real database at 320, 390, 768, 1024 and 1440: no sideways scroll, no target under 44px, no console errors, all Review Focus cases.
- [ ] Check-in, undo, season marking, filters, rating and status change end to end; real `watches` count unchanged.
- [ ] Update `AGENTS.md`, `README.md`, `tasks/todo.md`, `.claude/skills/verify/SKILL.md` where they describe the old interface.
- [ ] Independent review of the whole diff.
