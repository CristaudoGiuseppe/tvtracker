---
name: verify
description: Build, launch and drive TVTracker locally to verify a change end-to-end without touching real data.
---

# Verifying TVTracker changes

Next.js app + SQLite (better-sqlite3). The real library lives in `./data/tvtracker.db`
and is ALSO used by the local docker container (`tvtracker` on :3100). Never drive
check-ins/mutations against it.

## Safe DB copy (works while the container runs, WAL-safe)

```bash
sqlite3 data/tvtracker.db ".backup '<scratch>/data-verify/tvtracker.db'"
```

An empty `DATA_DIR` dir also works: migrations create a fresh DB (good for empty-state probes).

## Launch

```bash
DATA_DIR=<scratch>/data-verify npm run dev -- -p 3210   # .env supplies TMDB_READ_TOKEN
```

Ready when `curl -s localhost:3210` returns 200 (~10s).

## Drive (headless browser)

No Playwright browsers are downloaded, and repo has no Playwright dep.
Use the pyenv Python playwright with system Chrome:

```python
p.chromium.launch(channel="chrome", headless=True)
```

Gotchas:
- `wait_until="networkidle"` never settles in dev mode (HMR websocket) — use
  `domcontentloaded` + wait for a concrete locator (e.g. heading "Guarda ora").
- UI is Italian: check-in buttons are `Segna S.. · E.. come visto`, home heading
  "Guarda ora", empty state "Nessun episodio in coda".
- Check-ins write `watches` rows — verify the real DB stayed unchanged with
  `sqlite3 'file:data/tvtracker.db?mode=ro' 'select count(*) from watches'`.

## Cleanup

`lsof -ti :3210 | xargs kill`
