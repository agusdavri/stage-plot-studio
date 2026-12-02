# Stato del progetto

Ultimo aggiornamento: 2 dicembre 2026.

## Completato

- [x] Setup: Vite + TypeScript + Preact, ESLint, Prettier, Vitest, Playwright, CI con test e deploy su GitHub Pages.
- [x] Modello dati versionato con Zod, migrazioni, formato `.spstudio` (JSON gzip), JSON, XML.
- [x] Libreria di 596 elementi in 25 categorie, con simboli vettoriali, dati per canali/potenza/peso, ricerca; elementi personalizzati con import/export.
- [x] Editor 2D: pianta, viste frontale e laterale, griglia, aggancio, guide, selezione multipla e rettangolare, gruppi, blocco, livelli, ridimensiona/ruota, quote automatiche, misura con ritardo, testi, frecce, quote, richiami, cavi, legenda, menu contestuale, copia/incolla, annulla/ripeti.
- [x] Palco parametrico: rettangolare, a L, modulare, semicircolare, con passerella; quinte, fondale, proscenio, buca, scale, rampa.
- [x] Vista 3D dagli stessi dati: punti di vista, visuale musicista, prospettica/ortografica, FOV, ombre, fasci, etichette, viste salvate, PNG, GLB, schermo intero.
- [x] Lista canali collegata agli oggetti, 14 modelli, riordino, import CSV/XLSX, export CSV/XLSX e nomi per console.
- [x] Lista uscite, patch con stagebox e griglia porte, patch automatico.
- [x] Mix monitor con ascoltatore, richieste, contenuto e matrice.
- [x] Controlli automatici (phantom, porte, ingressi console, mix, canali incompleti).
- [x] Progetto: dati evento, orari, contatti, revisioni, logo, più scene.
- [x] Rider, corrente per fase, pesi, distinta materiali, cavi stimati, checklist.
- [x] Calcolatori audio ed elettrici.
- [x] Export: PDF A4/A3 multipagina, stampa, PNG, SVG, DXF, PNG 3D, GLB, CSV, XLSX, JSON, XML, `.spstudio`, viewer HTML, pacchetto ZIP, link in sola lettura.
- [x] Salvataggio automatico, più progetti, cronologia versioni, apertura con trascinamento, ripristino dell'ultimo progetto.
- [x] Interfaccia IT/EN, tema chiaro/scuro, scorciatoie, palette comandi, benvenuto con esempio e 6 modelli, tour guidato, presentazione, sola lettura.
- [x] Test: 45 unitari, 7 end-to-end (creazione, elementi, canali, salvataggio e ricarica, export PDF/PNG/SVG/DXF/CSV/.spstudio e riapertura, 3D, link condiviso, palette e lingua, modelli e pagine).
- [x] Documentazione: README, formato file, scorciatoie, decisioni.

## Misure

- Primo caricamento: ~150 kB gzip di JavaScript (Three.js e PDF caricati a richiesta); interfaccia pronta in ~0,3 s in locale.
- 254 oggetti in scena: ~22 ms per fotogramma durante il trascinamento in Chromium headless senza GPU.

## Limiti noti

- Le viste frontale e laterale sono generate e non modificabili direttamente.
- Gli oggetti 3D sono forme semplificate per categoria, non modelli dei prodotti reali.
- Sul telefono l'app è pensata per consultare ed esportare; l'editing comodo richiede tablet o computer. Lo zoom a pizzico sulla pianta non è ancora gestito (si usano i pulsanti di zoom).
- I limiti di caratteri delle console sono indicativi.
- Corrente, protezioni e lunghezze dei cavi sono stime per la pianificazione.
- Il PDF usa i font standard: caratteri non latini vengono rimossi.
- L'import XLSX legge il primo foglio con dati semplici (niente formule calcolate).
- Il DXF è R12 2D (linee, cerchi, testi su livelli): sufficiente per CAD, senza blocchi.
- Nessuna modalità offline installabile (PWA) e nessuna collaborazione in tempo reale: la condivisione è un'istantanea in sola lettura.

## Idee per il futuro

- PWA installabile e funzionante offline.
- Zoom a pizzico e gesti touch avanzati.
- Import di una planimetria (PDF/immagine/DXF) come sfondo in scala.
- Export di scene/nomi canale nei formati nativi delle console più diffuse.
- Modelli 3D più dettagliati per gli elementi principali.
- Stampa di etichette per cavi e stagebox.
- Collaborazione in tempo reale opzionale.
