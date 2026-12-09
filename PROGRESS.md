# Stato del progetto

Ultimo aggiornamento: 9 dicembre 2026.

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
- [x] App installabile (manifest e icone) e utilizzabile offline dopo la prima visita, 3D e PDF compresi; avviso quando è disponibile una nuova versione.
- [x] Salvataggio automatico, più progetti, cronologia versioni, apertura con trascinamento, ripristino dell'ultimo progetto.
- [x] Interfaccia IT/EN, tema chiaro/scuro, scorciatoie, palette comandi, benvenuto con esempio e 6 modelli, presentazione, sola lettura.
- [x] Redesign dell'interfaccia: token, icone a standard unico, tooltip con scorciatoie, schede raggruppate, Esporta come azione primaria, stati vuoti con azione al posto del tour, unità nei campi, pagine con intestazione e sezioni comprimibili, navigazione in basso su telefono (`docs/redesign/`).
- [x] Simboli della pianta ridisegnati: ~100 simboli a toni con dettagli realistici, un simbolo specifico per microfoni, fiati, chitarre, tastiere e dispositivi, tinte per famiglia di strumenti.
- [x] Interfaccia in stile Apple: grigi di sistema, controlli segmentati, menu traslucidi, libreria a riquadri, strumenti di annotazione in un menu, etichette di zone e americane senza sovrapposizioni.
- [x] Gerarchia visiva a tre piani (primo piano, contesto, sfondo) in pianta, viste frontale e laterale, 3D, PNG, SVG e PDF, con interruttore "Gerarchia" (acceso di default).
- [x] Secondo giro di rifinitura: numeri nel carattere di sistema, ambra solo per azioni e selezione, frecce dei menu disegnate come le icone, porte del patch con canale e nome leggibili, benvenuto su 3 colonne, campi dei calcoli allineati (decisione 42).
- [x] Test: 51 unitari, 15 end-to-end (creazione, elementi, canali, salvataggio e ricarica, export PDF/PNG/SVG/DXF/CSV/.spstudio e riapertura, 3D, link condiviso, palette e lingua, modelli e pagine, primo utilizzo senza istruzioni, nomi e tooltip dei pulsanti icona, focus visibile da tastiera, navigazione su telefono, pizzico e spostamento col dito, apertura offline, spostamento nella vista frontale, gerarchia visiva). Contrasto AA verificato su tutte le pagine nei due temi (`npm run check:contrast`).
- [x] Documentazione: README, formato file, scorciatoie, decisioni, sistema visivo e primo utilizzo (`docs/redesign/`).

## Misure

- Primo caricamento: 147,3 kB gzip in tutto (JS 117,4 + dizionario della lingua 11,4 + fflate 6,6 + runtime 0,8 + CSS 10,9); i dialoghi meno usati sono un chunk a richiesta; margine sotto i 150 kB ancora stretto; Three.js, PDF, l'altra lingua e le pagine secondarie caricati a richiesta. Prima dei nuovi simboli: 147,7 kB.
- 254 oggetti in scena: ~22 ms per fotogramma durante il trascinamento in Chromium headless senza GPU.

## Limiti noti

- Nelle viste frontale e laterale si spostano gli oggetti in larghezza (o profondità) e in altezza; dimensioni, rotazione e aggiunta di elementi restano in pianta.
- Gli oggetti 3D sono forme semplificate per categoria, non modelli dei prodotti reali.
- Sul telefono l'app è pensata per consultare ed esportare; l'editing comodo richiede tablet o computer. Sulla pianta si zooma con due dita e si sposta la vista trascinando uno spazio vuoto.
- I limiti di caratteri delle console sono indicativi.
- Corrente, protezioni e lunghezze dei cavi sono stime per la pianificazione.
- Il PDF usa i font standard: caratteri non latini vengono rimossi.
- L'import XLSX legge il primo foglio con dati semplici (niente formule calcolate).
- Il DXF è R12 2D (linee, cerchi, testi su livelli): sufficiente per CAD, senza blocchi.
- Nessuna collaborazione in tempo reale: la condivisione è un'istantanea in sola lettura.

## Idee per il futuro

- Gesti touch avanzati (rotazione a due dita, selezione rettangolare col dito).
- Import di una planimetria (PDF/immagine/DXF) come sfondo in scala.
- Export di scene/nomi canale nei formati nativi delle console più diffuse.
- Modelli 3D più dettagliati per gli elementi principali.
- Stampa di etichette per cavi e stagebox.
- Collaborazione in tempo reale opzionale.
