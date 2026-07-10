# Aggiornamenti 2026-07-10 — Guarda ora limitata, provider sulle card, hosting

Decisioni utente (via Q&A):
- "Guarda ora" mostra solo le **ultime 5 serie viste**; le altre (overflow + mai iniziate) in una sezione **"Guarda dopo"** compatta sulla stessa pagina.
- Loghi provider (max 3) **sotto il titolo** nelle card di "Le mie serie".
- Spazio disco: trovare dove ospitare l'app fuori dal Mac; la pulizia disco la fa l'utente.

## Piano
- [x] `splitWatchNext(items, limit=5)` in `lib/watch-next.ts` — TDD: test in `tests/watch-next.test.ts` prima
- [x] `WatchNextCard` variante `compact` (riga orizzontale, stessa logica check-in)
- [x] `app/page.tsx` — sezione principale (watchNow) + sezione "Guarda dopo" (watchLater)
- [x] `ShowCardVM.providerIds` → `providers` con logoPath; loghi sotto il titolo in `show-grid.tsx`; filtro piattaforma aggiornato
- [x] Verifica: `npx vitest run` verde, `npx tsc --noEmit` pulito, `npx next build` ok, smoke sul container/dev
- [x] Ricerca opzioni hosting (SQLite+Docker, single-user, auth assente → serve rete privata o auth davanti) e proposta

## Review
- 198 test verdi, typecheck pulito, build ok. Smoke con dati reali: home = 5 card grandi + "Guarda dopo" con 100 serie compatte; loghi provider presenti sulle card di Le mie serie. Container :3100 ri-buildato e verificato.
- Commit `72de681`. L'app NON ha autenticazione: qualunque hosting fuori LAN va messo dietro Tailscale o Basic Auth (vedi proposta hosting nel riepilogo di sessione).
- Migrazione altrove = repo + `data/tvtracker.db` + `.env`, poi `docker compose up -d --build` sul target.
