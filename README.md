# Stage Plot Studio

Web app gratuita e open source per tecnici audio, luci e video: **pianta del palco 2D**, **vista 3D**, **lista canali**, **patch**, **mix monitor**, **rider e scheda tecnica PDF**, tutto nel browser, senza account e senza server.

**Sito:** https://agusdavri.github.io/stage-plot-studio/

> English: Stage Plot Studio is a free, browser-only stage plot editor with 3D view, input list, patch, monitor mixes, rider and PDF tech sheet. The UI is available in Italian (default) and English (selector in the top bar).

## Cosa fa

| Area             | Funzioni                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pianta 2D        | Vista pianta, frontale e laterale (le ultime due generate dalla pianta). Trascina, ruota, ridimensiona, griglia con aggancio, guide intelligenti, selezione rettangolare, gruppi, blocchi, livelli (palco, audio, luci, video, backline, sicurezza, corrente, cavi, note), quote automatiche ai bordi del palco, misura con ritardo acustico, testi, frecce, quote, note con richiamo, cavi a più punti, legenda.            |
| Palco            | Rettangolare, a L, modulare, semicircolare, con passerella. Quinte, fondale, proscenio, buca, scale, rampa, distanza FOH.                                                                                                                                                                                                                                                                                                    |
| Libreria         | 596 elementi in 25 categorie (strumenti, microfoni con modello, aste, DI, stagebox, spie, IEM, PA, FOH, luci, truss, video, corrente, sicurezza, logistica, annotazioni). Ricerca per nome o modello, elementi personalizzati con import/export.                                                                                                                                                                             |
| 3D               | Generato dagli stessi dati della pianta. Orbita, punti di vista (FOH, pubblico, alto, lati, retro, visuale del musicista), prospettica/ortografica, FOV, fil di ferro, ombre, fasci luce, etichette, viste salvate, PNG, GLB (glTF), schermo intero.                                                                                                                                                                         |
| Canali           | Lista ingressi collegata agli oggetti: generazione automatica dagli strumenti, riordino con trascinamento, numerazione automatica, 48V, pad, HPF, polarità, gain, insert, gruppi, colore scribble, mix. 14 modelli di lista. Import CSV/XLSX, export CSV/XLSX e nomi per console con limite caratteri.                                                                                                                       |
| Patch            | Stagebox, sub-snake, splitter; griglia porte in/out, patch automatico, rilevamento conflitti.                                                                                                                                                                                                                                                                                                                                |
| Monitor          | Un mix per musicista: ascoltatore, diffusori collegati, richieste standard e libere, contenuto, matrice canali × mix con livelli.                                                                                                                                                                                                                                                                                            |
| Controlli        | Phantom su nastri o DI passive, porte doppie o fuori range, ingressi console oltre il limite del modello, canali senza sorgente/mic/patch, mix vuoti, spie senza mix.                                                                                                                                                                                                                                                        |
| Progetto e rider | Dati evento, orari, contatti, revisioni, logo, più scene/palchi, rider per reparto, tempi, corrente per fase con bilanciamento, peso totale, distinta materiali, cavi stimati, checklist carico/montaggio/soundcheck.                                                                                                                                                                                                        |
| Calcoli          | Ritardo/distanza, SPL alla distanza, SPL da sensibilità, somma di livelli, somma coerente, lunghezza d'onda, copertura, corrente di linea, tabella delay, conversioni (m/ft, dB, dBu/V, dBV).                                                                                                                                                                                                                                |
| Export           | PDF multipagina A4/A3 vettoriale, stampa, PNG, SVG, DXF, PNG 3D, GLB, CSV, XLSX, JSON, XML, `.spstudio`, viewer HTML autonomo, **pacchetto produzione ZIP**, link di condivisione in sola lettura.                                                                                                                                                                                                                           |
| Lavoro           | Wizard "Nuovo progetto" con preset e misure del palco, salvataggio automatico locale (IndexedDB) o su un file `.spstudio` del computer (Chrome/Edge), cronologia versioni, più progetti, annulla/ripeti illimitato, apertura file con trascinamento, palette comandi (Ctrl/Cmd+K), scorciatoie, tema chiaro/scuro, modalità presentazione e sola lettura, stati vuoti con azioni suggerite, progetto di esempio e 6 modelli. |

## Privacy

Tutto gira nel browser, senza account. I progetti restano nel `IndexedDB` del dispositivo oppure in un file `.spstudio` che scegli tu sul computer (mettilo in una cartella di iCloud, Google Drive o Dropbox per averlo su più computer); escono solo i file che esporti tu. Il link di condivisione contiene il progetto compresso nella parte dopo `#`, che i browser non inviano al server.

## Guida rapida

1. All'avvio scegli **Progetto di esempio**, un modello o **Progetto vuoto**.
2. Imposta il palco nel pannello **Proprietà** (senza selezione).
3. Cerca nella **Libreria** e trascina gli elementi sulla pianta: strumenti e microfoni creano i canali, spie e in-ear creano i mix.
4. Rifinisci la lista in **Canali**, assegna le porte in **Patch**, compila i mix in **Monitor**.
5. Controlla la scheda **Controlli** (il badge in alto segnala errori e avvisi).
6. Esporta da **Esporta**: PDF, immagini, liste, file di progetto o pacchetto ZIP.

Coordinate: metri. In pianta il pubblico è in basso; il lato destro del palco visto dai musicisti (SR, _stage right_) è a sinistra del disegno.

- Formato file: [docs/FORMAT.md](docs/FORMAT.md)
- Scorciatoie: [docs/SHORTCUTS.md](docs/SHORTCUTS.md)
- Scelte progettuali: [DECISIONS.md](DECISIONS.md)
- Stato e limiti: [PROGRESS.md](PROGRESS.md)

## Sviluppo

Requisiti: Node 22.

```bash
npm ci
npm run dev          # server di sviluppo
npm test             # test unitari (Vitest)
npm run build        # type-check + build in dist/
npm run test:e2e     # test end-to-end (Playwright, avvia npm run preview)
npm run lint         # ESLint
npm run format       # Prettier
```

Stack: TypeScript, Vite, Preact, Three.js, jsPDF + svg2pdf.js, Zod, fflate. 3D e PDF sono caricati solo quando servono.

Struttura:

```
src/model      schema versionato (Zod), migrazioni, operazioni sulla scena
src/library    libreria elementi, simboli, modelli di lista canali
src/calc       audio, corrente, cavi, distinta, controlli
src/render     pianta e viste in SVG (usate da editor, PNG, SVG, PDF)
src/three      scena 3D, render fuori schermo, export glTF
src/io         .spstudio, JSON, XML, CSV, XLSX, DXF, viewer HTML
src/pdf        scheda tecnica PDF
src/ui         interfaccia
src/i18n       testi IT/EN
tests/unit     test unitari
tests/e2e      test end-to-end
```

Il deploy su GitHub Pages avviene dalla CI (`.github/workflows/ci.yml`) a ogni push su `main`, dopo lint, test unitari, build e test E2E.

## Licenza

MIT
