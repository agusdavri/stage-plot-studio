# Stato del progetto

Ultimo aggiornamento: 27 dicembre 2026.

## Completato

- [x] Setup: Vite + TypeScript + Preact, ESLint, Prettier, Vitest, Playwright, CI con test e deploy su GitHub Pages.
- [x] Modello dati versionato con Zod, migrazioni, formato `.spstudio` (JSON gzip), JSON, XML.
- [x] Libreria di 721 elementi in 26 categorie, di cui 118 modelli reali di marca (chitarre e bassi, ampli, radio e in-ear Shure/Sennheiser/altri, antenne, spie e fill), con simboli vettoriali, dati per canali/potenza/peso, ricerca; elementi personalizzati con import/export.
- [x] Editor 2D: pianta, viste frontale e laterale, griglia, aggancio, guide, selezione multipla e rettangolare, gruppi, blocco, livelli, ridimensiona/ruota, quote automatiche, misura con ritardo, testi, frecce, quote, richiami, cavi, legenda, menu contestuale, copia/incolla, annulla/ripeti.
- [x] Uso su telefono, tablet e trackpad: barra in basso, fogli, gesti, menu a pressione lunga (decisioni 91-93, test in `tests/e2e/devices.spec.ts`).
- [x] Stile della pianta con luce, ombre e colori dei proiettori; 3D con atmosfera da concerto (decisioni 94-95).
- [x] Line check dal telefono, etichette da stampare per cavi e mixer, planimetria di sfondo in scala (decisioni 96-98).
- [x] Palco parametrico: rettangolare, a L, modulare, semicircolare, con passerella; quinte, fondale, proscenio, buca, scale, rampa.
- [x] Vista 3D dagli stessi dati: punti di vista, visuale musicista, prospettica/ortografica, FOV, ombre, fasci, etichette, viste salvate, PNG, GLB, schermo intero.
- [x] Lista canali collegata agli oggetti, 14 modelli, riordino, import CSV/XLSX, export CSV/XLSX e nomi per console. Caselle di selezione con barra delle azioni di gruppo (sposta, elimina), colonne nascondibili con preset "Solo essenziali", nessuna selezione del testo nelle righe (decisioni 67-70).
- [x] Lista uscite, patch con stagebox e griglia porte, patch automatico.
- [x] Mix monitor con ascoltatore, richieste, contenuto e matrice.
- [x] Controlli automatici (phantom, porte, ingressi console, mix, canali incompleti).
- [x] Progetto: dati evento, orari, contatti, revisioni, logo, più scene.
- [x] Rider, corrente per fase, pesi, distinta materiali, cavi stimati, checklist.
- [x] Calcolatori audio ed elettrici.
- [x] PDF rifinito: caratteri Helvetica al posto del Times, pianta e viste in scala tonda con barra di scala, viste frontale e laterale senza tagli con etichette impaginate, tabelle senza colonne vuote, copertina con orari; quote del palco mai sopra le scritte dei lati (decisioni 72-75).
- [x] Export: PDF A4/A3 multipagina, stampa, PNG, SVG, DXF, PNG 3D, GLB, CSV, XLSX, JSON, XML, `.spstudio`, viewer HTML, pacchetto ZIP, link in sola lettura.
- [x] App installabile (manifest e icone) e utilizzabile offline dopo la prima visita, 3D e PDF compresi; avviso quando è disponibile una nuova versione.
- [x] Salvataggio automatico, più progetti, cronologia versioni, apertura con trascinamento, ripristino dell'ultimo progetto.
- [x] Interfaccia IT/EN, tema chiaro/scuro, scorciatoie, palette comandi, benvenuto con esempio e 6 modelli, presentazione, sola lettura.
- [x] Redesign dell'interfaccia: token, icone a standard unico, tooltip con scorciatoie, schede raggruppate, Esporta come azione primaria, stati vuoti con azione al posto del tour, unità nei campi, pagine con intestazione e sezioni comprimibili, navigazione in basso su telefono (`docs/redesign/`).
- [x] Simboli della pianta ridisegnati: ~100 simboli a toni con dettagli realistici, un simbolo specifico per microfoni, fiati, chitarre, tastiere e dispositivi, tinte per famiglia di strumenti.
- [x] Una sagoma propria per ognuno dei ~720 elementi del catalogo (anche i modelli di marca), simboli divisi per famiglia in `src/library/symbols/`, test che vieta simboli condivisi tra oggetti diversi (decisioni 59-62).
- [x] Interfaccia in stile Apple: grigi di sistema, controlli segmentati, menu traslucidi, libreria a riquadri, strumenti di annotazione in un menu, etichette di zone e americane senza sovrapposizioni.
- [x] Etichette della pianta discrete (testo su una riga, nome e canali), attaccate al loro simbolo e impaginate senza sovrapposizioni fra loro né sopra gli strumenti, richiami corti solo se servono, evidenziate al passaggio del mouse; uguali in editor, PNG, SVG e PDF (decisioni 64-66, 82).
- [x] Opzioni delle etichette per progetto (mostra, dimensione, riquadro, 3 caratteri, 3 disposizioni tra cui numeri e legenda), anche in PNG, SVG e PDF; canali collegati agli oggetti dalla lista canali e dal pannello Proprietà; niente numeri di canale in pianta.
- [x] Gerarchia visiva a tre piani (primo piano, contesto, sfondo) in pianta, viste frontale e laterale, 3D, PNG, SVG e PDF, con interruttore "Gerarchia" (acceso di default).
- [x] Wizard "Nuovo progetto": preset di palco (vuoto, club, teatro, festival, conferenza, semicircolare) e modelli, titolo obbligatorio, evento, data, forma e misure del palco con anteprima dal vivo, scelta di dove salvare.
- [x] Progetto collegato a un file `.spstudio` sul computer (Chrome/Edge): si riscrive a ogni salvataggio automatico, si ritrova riaprendo il progetto, carica la versione del file se è più recente (sincronizzazione con iCloud/Drive/Dropbox). Su Safari e Firefox il file si scarica. La barra di stato mostra dove è salvato il progetto e lo stato del salvataggio.
- [x] Secondo giro di rifinitura: numeri nel carattere di sistema, ambra solo per azioni e selezione, frecce dei menu disegnate come le icone, porte del patch con canale e nome leggibili, benvenuto su 3 colonne, campi dei calcoli allineati (decisione 53).
- [x] Vista 3D da pre-produzione: modelli procedurali dettagliati per ogni famiglia, materiali PBR e texture procedurali, environment map, ombre morbide, occlusione ambientale, luci di scena, qualità Auto/Bozza/Bella/Presentazione e inquadrature Regia FOH, Pubblico, Dall'alto, Dalla batteria con transizione (decisioni 54-58, `docs/redesign/3D-AUDIT.md`).
- [x] Musicisti nella vista 3D: per ogni strumento suonato compare chi lo suona nella posa giusta (chitarra a tracolla, dietro la tastiera, seduto alla batteria o al pianoforte, fiati in bocca, dietro il microfono); più strumenti della stessa persona diventano un solo musicista (vicinanza o campo "Suonato da" nel pannello), le persone già in pianta hanno la precedenza, interruttore "Musicisti" (decisioni 76-80).
- [x] Test: 83 unitari (scena 3D d'esempio in tre qualità, ogni oggetto del catalogo con un modello 3D non vuoto), 20 end-to-end (creazione, elementi, canali, salvataggio e ricarica, export PDF/PNG/SVG/DXF/CSV/.spstudio e riapertura, 3D, link condiviso, palette e lingua, modelli e pagine, primo utilizzo senza istruzioni, nomi e tooltip dei pulsanti icona, focus visibile da tastiera, navigazione su telefono, pizzico e spostamento col dito, apertura offline, spostamento nella vista frontale, gerarchia visiva, wizard con misure scelte, file collegato e download dove l'API manca, modelli di marca, selezione e colonne della lista canali). Contrasto AA verificato su tutte le pagine nei due temi (`npm run check:contrast`).
- [x] Documentazione: README, formato file, scorciatoie, decisioni, sistema visivo e primo utilizzo (`docs/redesign/`).

## Misure

- Primo caricamento: 221,7 kB gzip su un obiettivo di 250 kB, oggi solo un avviso (decisione 63), misurato da `npm run check:size`: JS 174,0 (con i simboli per elemento, punto 61) + catalogo dei modelli di marca 16,9 + dizionario della lingua 12,0 + CSS 11,2 + fflate 6,6 + runtime 0,8. Three.js, PDF, l'altra lingua, le pagine secondarie e i dialoghi (wizard compreso) sono caricati a richiesta.
- Vista 3D (scena d'esempio + 120 oggetti, qualità Bella): 569 draw call, ~541.000 triangoli; Three.js e modelli (~216 kB gzip) caricati solo con la scheda 3D o l'export.
- 254 oggetti in scena: ~22 ms per fotogramma durante il trascinamento in Chromium headless senza GPU.

## Limiti noti

- Nelle viste frontale e laterale si spostano gli oggetti in larghezza (o profondità) e in altezza; dimensioni, rotazione e aggiunta di elementi restano in pianta.
- I modelli 3D sono procedurali e stilizzati: sagome e proporzioni dei prodotti reali, senza loghi né dettagli fotografici.
- Sul telefono l'app è pensata per consultare ed esportare; l'editing comodo richiede tablet o computer. Sulla pianta si zooma con due dita e si sposta la vista trascinando uno spazio vuoto.
- I limiti di caratteri delle console sono indicativi.
- Corrente, protezioni e lunghezze dei cavi sono stime per la pianificazione.
- Il PDF usa i font standard: caratteri non latini vengono rimossi.
- L'import XLSX legge il primo foglio con dati semplici (niente formule calcolate).
- Il DXF è R12 2D (linee, cerchi, testi su livelli): sufficiente per CAD, senza blocchi.
- Nessuna collaborazione in tempo reale: la condivisione è un'istantanea in sola lettura.
- Il collegamento a un file sul computer funziona solo su Chrome ed Edge desktop; su Safari e Firefox il file si scarica a ogni salvataggio manuale. Un file aperto con "Apri" non resta collegato: per collegarlo si usa "Salva su file…".
- Nessun account: per avere i progetti su più computer si salva il file in una cartella sincronizzata (iCloud, Google Drive, Dropbox).

## Idee per il futuro

- Gesti touch avanzati (rotazione a due dita, selezione rettangolare col dito).
- Import di una planimetria (PDF/immagine/DXF) come sfondo in scala.
- Export di scene/nomi canale nei formati nativi delle console più diffuse.
- Stampa di etichette per cavi e stagebox.
- Collaborazione in tempo reale opzionale.
