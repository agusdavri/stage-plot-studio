# Decisioni di progetto

Registro delle scelte fatte durante lo sviluppo, con il motivo. Le più recenti in fondo.

1. **Repository pubblica, app gratuita.** Su indicazione del committente il progetto è pubblico e accessibile a tutti. Nessun dato personale nel codice, negli esempi o nei commit: i progetti d'esempio usano nomi, luoghi e contatti fittizi (`example.com`).
2. **Solo client, nessun backend.** Salvataggio in IndexedDB (con fallback localStorage), condivisione tramite hash dell'URL, export su file. Niente account, niente costi di hosting, privacy per costruzione.
3. **GitHub Pages dal branch `gh-pages`.** La CI pubblica `dist/` con `peaceiris/actions-gh-pages` dopo lint, test e build. Scelto perché l'API di configurazione Pages non era disponibile dall'ambiente di sviluppo; il branch dedicato funziona senza configurazione manuale.
4. **Base Vite relativa (`./`).** Lo stesso build funziona sotto `/stage-plot-studio/`, in locale e in `npm run preview` per i test E2E.
5. **Preact invece di React.** Stessa API a componenti, bundle molto più piccolo: il primo caricamento resta sotto i 150 kB gzip; Three.js e jsPDF sono caricati solo quando servono (chunk separati).
6. **Store unico con cronologia a snapshot.** Ogni modifica clona il progetto (`structuredClone`) e salva lo stato precedente: annulla/ripeti affidabile e semplice. I trascinamenti sono "gesture" che producono una sola voce di cronologia. Limite 1000 passi.
7. **Un solo modello dati per 2D, 3D, liste ed export.** La pianta è la fonte di verità; viste frontale e laterale, 3D, PDF, DXF e liste sono derivati. Per questo le viste frontale/laterale sono in sola lettura.
8. **Simboli come primitive geometriche in metri** (`src/library/glyphs.ts`), riusati da editor, SVG/PNG/PDF e DXF: un solo disegno per elemento, scalabile e stampabile in vettoriale.
9. **Canali collegati agli oggetti.** Aggiungere uno strumento crea i suoi canali; eliminarlo elimina i canali collegati (e i mix automatici rimasti vuoti), con annulla disponibile. Il numero di canale è la posizione in lista; l'ingresso console vale il numero di canale salvo indicazione diversa.
10. **Formato `.spstudio` = JSON + gzip, versionato, validato con Zod**, con migrazioni esplicite. JSON leggibile per l'interoperabilità, compressione per file piccoli. XML tipizzato senza perdite come alternativa.
11. **XLSX scritto in proprio** (OOXML minimale con stringhe inline) e letto con un parser minimale: evita una dipendenza pesante e copre l'uso reale (liste con intestazione).
12. **PDF con jsPDF + svg2pdf.js.** Piante e viste restano vettoriali; tabelle disegnate con un motore semplice con intestazioni ripetute e salti pagina. Font standard PDF: i caratteri fuori da Latin-1 vengono sostituiti o rimossi.
13. **Limiti di scribble strip approssimati** per modello di console (`src/model/consoles.ts`): valori indicativi per avvisi e accorciamento, non specifiche ufficiali.
14. **Calcoli elettrici indicativi.** Corrente per fase con bilanciamento automatico, protezione e sezione suggerite con margine del 25%: utili in pianificazione, con avviso esplicito che la verifica spetta a un elettricista.
15. **Lunghezze dei cavi stimate** con percorso "a L" in pianta + salita + scorta, arrotondate alle taglie commerciali.
16. **Interfaccia in italiano di default, inglese selezionabile.** Tutti i testi in `src/i18n/it.ts` e `en.ts`; un test verifica che ogni chiave usata esista in entrambe le lingue e che i segnaposto coincidano. I nomi degli elementi di libreria sono nei dati in entrambe le lingue.
17. **Link al repository nel menu "Informazioni".** È l'indirizzo pubblico del progetto (necessario per documentazione e segnalazioni), non un dato personale.
18. **Aggiunta col clic in un punto libero.** Gli elementi aggiunti dalla libreria senza trascinamento vengono posizionati nel primo spazio libero vicino al centro del palco, invece di sovrapporsi.
19. **Controlli memorizzati per versione.** I controlli automatici si ricalcolano una volta per modifica e non durante i trascinamenti: con 250 oggetti il trascinamento resta fluido.
