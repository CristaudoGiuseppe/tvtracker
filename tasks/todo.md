# Aggiornamenti 2026-07-10 — Guarda ora limitata, provider sulle card, hosting

Decisioni utente (via Q&A):
- "Guarda ora" mostra solo le **ultime 5 serie viste**; le altre (overflow + mai iniziate) in una sezione **"Guarda dopo"** compatta sulla stessa pagina.
- Loghi provider (max 3) **sotto il titolo** nelle card di "Le mie serie".
- Spazio disco: trovare dove ospitare l'app fuori dal Mac; la pulizia disco la fa l'utente.

## Piano
- [ ] `splitWatchNext(items, limit=5)` in `lib/watch-next.ts` — TDD: test in `tests/watch-next.test.ts` prima
- [ ] `WatchNextCard` variante `compact` (riga orizzontale, stessa logica check-in)
- [ ] `app/page.tsx` — sezione principale (watchNow) + sezione "Guarda dopo" (watchLater)
- [ ] `ShowCardVM.providerIds` → `providers` con logoPath; loghi sotto il titolo in `show-grid.tsx`; filtro piattaforma aggiornato
- [ ] Verifica: `npx vitest run` verde, `npx tsc --noEmit` pulito, `npx next build` ok, smoke sul container/dev
- [ ] Ricerca opzioni hosting (SQLite+Docker, single-user, auth assente → serve rete privata o auth davanti) e proposta

## Review
(da compilare a fine lavoro)
