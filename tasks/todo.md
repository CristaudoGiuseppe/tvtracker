# Coriandoli, menu flottante, pannelli dal basso 2027-01-02

Nessun commit prima dell'ok di Giuseppe sull'animazione.

## Piano
- [x] Coriandoli CSS dal basso quando un check-in porta una serie in pari (Guarda, Serie, pagina serie)
- [x] Menu flottante in vetro, stile iOS 27 (capsula unica, Cerca dentro la barra), regole "glass" della pagina Notion
- [x] Barra di scorrimento della pagina non più sopra il menu
- [x] Barretta rosa tolta dall'elenco Serie
- [x] Statistiche e Impostazioni come pannello dal basso con X in alto a destra; testi segnati rimossi
- [x] Suite, typecheck, build, prova in WebKit e Chrome su copia del DB
- [x] Secondo giro: coriandoli a ventaglio dal centro in basso, Cerca staccata e rosa, lente di vetro tra le schede
- [x] Ok di Giuseppe sulle animazioni, poi commit
- [ ] Prova su iPhone vero: sfocatura del vetro e barra di scorrimento

## Review
- 222 test, typecheck e build ok. Provato in WebKit e Chrome (393, 320 e 1280 px) su una copia del DB; checksum dei DB reali invariati.
- Coriandoli solo per il singolo check-in che porta in pari, non per "segna tutta la serie". Con "riduci movimento" resta solo il messaggio.
- Contrasto del menu con bianco pieno sotto: 6,9:1 barra, 5:1 scheda attiva; icona di Cerca 7,3:1.
- WebKit headless non disegna `backdrop-filter`: la sfocatura è verificata solo in Chrome.

# Redesign "Il prossimo episodio" 2026-12-31

Spec: `docs/superpowers/specs/2026-12-31-visto-redesign-design.md`. Piano: `docs/superpowers/plans/2026-12-31-visto-redesign.md`.

## Piano
- [x] Dati: celle per stagione, minuti rimasti, undo film, rimozione voto
- [x] Fondamenta: token, Archivo, nav, primitive, sheet, cofanetto, pagina illuminata
- [x] Guarda: codice scritto
- [x] Guarda: interazioni verificate
- [x] Serie e film (dettaglio)
- [x] Librerie Serie e Film
- [x] Uscite, Statistiche, Cerca, Impostazioni
- [x] Suite, typecheck, build, sweep a 5 larghezze, review indipendente
- [ ] Prova su iPhone vero (Safari)

## Review
- 218 test, typecheck e build di produzione ok. 9 pagine a 5 larghezze (320-1440): nessuno scroll laterale, nessuna immagine rotta, nessun errore in console.
- La review indipendente ha trovato 12 problemi, tutti chiusi: 11 corretti, 1 rimozione voluta (data dell'ultima visione). I più seri: il doppio tocco segnava due episodi, un "Annulla" vecchio agiva sullo stato sbagliato, un filtro piattaforma poteva far cadere la pagina.
- Prove fatte solo su copie del DB; checksum del DB reale invariato.
- Nessuna modifica allo schema, nessuna nuova dipendenza.

# Episodio casuale 2026-07-16 — "Sorprendimi" sulla home

Decisioni utente (via Q&A): pool = prossimo episodio di una serie casuale della coda watch-next (Guarda ora + Guarda dopo, mai fuori ordine); UI = pulsante dado nell'header della home → card in evidenza "Scelto per te" con check-in + "Un altro" (reroll). Pick tutto client-side, nessuna nuova API.

## Piano
- [x] `icons.tsx`: nuova `DiceIcon` (stile line-icon esistente)
- [x] `watch-next-home.tsx` (nuovo, client): header + pulsante Sorprendimi, sezione "Scelto per te" (WatchNextCard riusata, reroll esclude il pick corrente, disabilitato con <2 serie), griglie Guarda ora/dopo spostate qui da page.tsx
- [x] `page.tsx`: resta server (fetch + mapping), delega il body a WatchNextHome
- [x] Verifica: build ok + flow guidato via Playwright/Chrome headless su copia del DB (pick, 5 reroll senza ripetizioni consecutive, check-in dalla card in evidenza → "Segnato ora" + progress avanzata, DB reale intatto, coda vuota → pulsante nascosto + empty state)

## Review
- Pick 100% client-side: nessuna nuova API/route, la home aveva già tutti i dati. `page.tsx` resta server component (fetch+mapping), il body va in `WatchNextHome` (client) perché pulsante header e card in evidenza condividono lo stato.
- La card in evidenza è la `WatchNextCard` esistente (check-in incluso, zero duplicazione); `key={showId}` la rimonta a ogni reroll, `empty:hidden` sul wrapper evita il ring orfano se la card si ritira dopo l'ultimo episodio.
- Dopo il check-in dalla card in evidenza la stessa serie appare anche prima nella griglia sotto (router.refresh) — duplicazione voluta, è uno spotlight.
- Creato `.claude/skills/verify/SKILL.md` con la ricetta di verifica locale (backup WAL-safe del DB, dev server su porta separata, Playwright+Chrome di sistema).

# Mobile polish 2026-07-16 — footer, nav iPhone, menu stato, nuovo stato "In pausa"

## Piano
- [x] Rimosso footer TMDB ("Questo prodotto usa l'API TMDB…") da `layout.tsx` (uso personale)
- [x] Nav iPhone: aggiunto `viewport-fit=cover` (senza, `safe-area-inset-bottom` = 0) + clearance 21px sopra la safe area (HIG: l'home indicator possiede una striscia ~21pt)
- [x] Menu stato: posizionamento viewport-aware — si apre verso l'alto se manca spazio sotto (evita nav/bordo schermo), si ancora a sinistra se sborderebbe a sinistra; z-50 sopra la nav
- [x] Nuovo stato memorizzato `paused` ("In pausa", grigio pietra): serie iniziate ma in attesa — esclusa da "Guarda ora" (che legge solo `watching`). Toccati: status-menu, library.ts, watch-next.ts, schema (commento), shows/page, show/[id], ui.tsx, globals.css. Nessuna migrazione (colonna text)
- [x] Build ok, deploy Fly

## Round 3: after the first days on the phone (2027-01-02)

- [x] No pink mark on the next episode, anywhere
- [x] Season strip: unaired episodes are a faint box, no longer an open line
- [x] Uscite is now Prossimamente
- [x] Filters move like the menu (`TabLens` in `Chips`); order and filters behind one button
- [x] "Altre in corso" and "Mai iniziate" are buttons with their posters inside, no arrow
- [x] Artwork runs under the menu: no band at the end of the page
- [x] Statistiche and Impostazioni in a profile menu, top right; Sorprendimi below the rows
- [x] Guarda proposes at most three shows, no refill (`getHomeQueue`)
- [x] Time left on Guarda, in the lists and on the show page
- [x] Cerca is neutral
- [x] Second look: covers fill the two buttons ("Riprendi una serie", "Inizia una serie"); one thin
      bar per season, all the same width, instead of season boxes (`ShowBar`); time left in bold, episode runtime next to its title
- [x] User confirms the preview
- [x] `/verify`, commit, deploy

**Review.** 227 tests, typecheck and build pass. Driven in Chrome and WebKit on copies of the
database; the real one is unchanged. Found while testing: the tap that closed the profile menu
also pressed "Segna come visto" underneath, so the popover is now a full-screen layer.
To check on the iPhone: blur, smoothness, the top of the artwork pages.
