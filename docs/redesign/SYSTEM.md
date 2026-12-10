# Sistema visivo

Regole introdotte dal redesign di dicembre 2026. I valori sono in `src/styles.css` (`:root` per il tema scuro, `:root[data-theme='light']` per il chiaro): nei componenti non si scrivono colori, dimensioni di testo, raggi o spaziature a mano.

## Token

| Gruppo     | Token                                                                        | Valori                             | Uso                                                                                                                          |
| ---------- | ---------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Testo      | `--t-xs/sm/md/lg/xl`                                                         | 11 / 12 / 13 / 15 / 22 px          | didascalie e badge / controlli compatti e tabelle / testo base / titoli di sezione e dialoghi / titoli di pagina e risultati |
| Peso       | `--w-regular/medium/bold`                                                    | 400 / 500 / 600                    |                                                                                                                              |
| Spaziatura | `--s-half`, `--s-1`…`--s-10`                                                 | 2, 4, 8, 12, 16, 20, 24, 32, 40 px | base 4 px; utility `mt-*`, `mb-*`, `gap-*`, `p-*`                                                                            |
| Raggi      | `--r-sm/md/lg/xl`                                                            | 6 / 8 / 12 / 16 px                 | badge e kbd / controlli e voci di menu / schede e pannelli fluttuanti / dialoghi                                             |
| Altezze    | `--ctl-h`, `--ctl-h-sm`, `--bar-h`                                           | 32 / 28 / 52 px                    | controlli, controlli compatti, barra superiore                                                                               |
| Superfici  | `--bg`, `--bg-1`…`--bg-4`                                                    |                                    | fondo, pannelli e schede, campi e pulsanti, hover, premuto                                                                   |
| Testo      | `--fg`, `--fg-2`, `--fg-3`                                                   |                                    | primario, secondario, terziario: tutti AA (≥ 4,5:1) sulle superfici                                                          |
| Accento    | `--accent`, `--accent-fg`, `--accent-text`, `--accent-soft`, `--accent-line` | ambra invariata                    | riempimento del pulsante primario, testo sopra l'accento, accento usato come testo (AA), sfondi e bordi tenui                |
| Semantici  | `--danger`, `--warn`, `--ok`, `--info` + `-text` + `-soft`                   |                                    | indicatore pieno, testo AA, sfondo tenue                                                                                     |
| Focus      | `--focus`, `--focus-ring`                                                    | doppio anello 2 + 2 px             | visibile su qualsiasi superficie, anche dentro tabelle e su pulsanti accento                                                 |

Numeri: stesso carattere dell'interfaccia con cifre a larghezza fissa (`font-variant-numeric: tabular-nums`, classe `.num` nel testo). Il monospazio (`--mono`, `.mono`) resta solo per formule, codice e tasti.

Menu a tendina: freccia disegnata come le icone (`--chev`, tratto 1,75, due varianti per tema) al posto di quella di sistema; testo lungo troncato con i puntini anche nei campi delle tabelle.

Stati dei controlli: hover `--bg-3`, premuto `--bg-4` o `aria-pressed` (neutro, non accento), disabilitato opacità 0,45 e cursore "not-allowed", focus solo con `:focus-visible`.

## Stile "Apple" (dicembre 2026)

- Superfici: grigi di sistema; bordi `--line`/`--line-2` quasi trasparenti; ombre leggere con un filo da 0,5 px.
- Controlli segmentati (`--seg-bg` binario, `--seg-on` segmento attivo con ombra): navigazione principale, viste Pianta/Frontale/Laterale, strumenti, gruppi di pulsanti. Lo stato attivo è neutro, non ambra.
- Vetro (`--glass` + `backdrop-filter`): menu, popover, controllo dello zoom.
- Pulsanti pieni senza bordo con ombra sottile; un solo pulsante ambra per schermata. Anche numeri di mix, risultati dei calcoli e barre di carico sono neutri: l'ambra non si usa come decorazione.
- Libreria a riquadri 56 px con il simbolo a 40 px.
- Il blocco sta in fondo a `styles.css`, prima delle regole responsive, che continuano a vincere.

## Simboli della pianta

`src/library/glyphs.ts`, vista dall'alto in metri, +y verso il pubblico. Un colore per oggetto, declinato in toni: `soft` (corpo), `mid` (parti in rilievo), `strong` (dettagli scuri), `solid`, `bg` (fori e superfici chiare). `sw` moltiplica il tratto (0 = senza contorno). Niente testo dentro i simboli. Ogni elemento ha la sua sagoma reale (decisione 59): primitive in `src/library/glyphKit.ts`, simboli per famiglia in `src/library/symbols/*.ts` (`GLYPHS`, `ITEMS`, `VARIANTS`), modelli di marca in `modelGlyphs.ts` (`MODEL_SYMBOLS`). Un simbolo si condivide solo tra misure dello stesso oggetto (`VARIANTS`); `tests/unit/glyphUnique.test.ts` lo verifica. Leggibilità: una sagoma esterna caratteristica e 2-5 dettagli forti; sugli oggetti piccoli dettagli pieni o tratto ≥ 1 (i tratti sottili spariscono). Tavole di controllo: `tests/unit/glyphSheet.test.ts` + `scripts/glyph-sheet.mjs`. Le tinte per famiglia sono in `PALETTES[theme].cats`.

## Gerarchia visiva dei disegni

`visualTier()` in `src/render/tier.ts` (stili in `TIER_STYLE`): primo piano 100 % (persone, strumenti, microfoni e aste, DI, spie), contesto 62 % (pedane, PA, stagebox, luci, video, safety), sfondo 30 % (americane, zone, tappeti, cavi, corrente). Ordine di disegno sfondo → contesto → primo piano; selezionati e hover al 100 %; spessore del tratto ed etichette seguono il piano. Vale in pianta, frontale/laterale, 3D ed export; interruttore "Gerarchia" nella barra della pianta.

## Gerarchia

- Una sola azione primaria (`.btn.primary`) per schermata: "Esporta" nella barra superiore, "Scarica PDF" nella pagina Esporta, "+ Canale" in Canali, "Patch automatico" in Patch, "Aggiungi mix" in Monitor.
- Azioni secondarie raggruppate in menu a tendina (`Dropdown`) o popover; azioni avanzate in sezioni comprimibili (`details.section`) chiuse di default.
- Ogni pagina comincia con `PageHead`: titolo, una frase che dice a cosa serve, azioni a destra.
- Le tabelle con selezione multipla hanno una casella per riga e una nell'intestazione; le azioni sui selezionati stanno in una barra (`.sel-bar`) sopra la tabella che compare solo con una selezione. Le celle non selezionano testo (`user-select: none`), i campi sì.
- Ogni lista vuota usa `Empty`: icona, cosa manca, cosa fare, pulsante per farlo.
- Le unità sono suffissi dentro il campo (`.unit-input`), mai tra parentesi nelle etichette. Etichette in frase normale, non in maiuscolo (il maiuscoletto resta solo per le intestazioni di sezione dei pannelli).

## Etichette della pianta

Testo semplice su una riga, senza riquadri: nome in sans 600 (inchiostro) e, dopo uno spazio, canali o mix in monospazio grigio all'86 %, con alone del colore di sfondo. Corpo 14 cm × moltiplicatore del piano (contesto e sfondo in grigio 500). Modello e strumento non vanno in pianta (stanno in Proprietà e in legenda). Posizione da `layoutLabels()` (`src/render/labels.ts`): attaccata al simbolo, di preferenza sotto; se serve una linea di richiamo è grigia, sottile e lunga al massimo ~30 cm. Nell'editor l'etichetta dell'oggetto sotto il mouse o selezionato diventa ambra. Mai etichette sovrapposte.

Opzioni per progetto (`settings.labels`, menu "Etichette" della barra): mostra/nascondi, dimensione 60–200 %, riquadro neutro (fondo, bordo grigio 0,05 em, raggio 0,22 em), carattere Moderno/Classico/Tecnico (PDF: Helvetica/Times/Courier, attributo `data-pdf-font`), disposizione Sotto / A lato / Numeri e legenda. I canali non compaiono in pianta.

## Esporta

Scheda PDF in due colonne: opzioni (≈ 340 px) e anteprima del documento vero (`.pdf-frame`, visore del browser). Accanto a ogni sezione la sua pagina come pulsante (`.sec-page`, neutro, attivo su `--bg-3`). Le scelte si salvano da sole in `settings.export` e nel browser (decisioni 89-90); sotto 900 px l'anteprima va sopra le opzioni, sotto 640 px si accorcia.

## Icone

`src/ui/icons.tsx`, un solo standard:

- griglia 24 × 24, area utile 20 × 20 (2 px di margine);
- solo contorno: `fill="none"`, `stroke="currentColor"`, `stroke-width="1.75"`, `stroke-linecap="round"`, `stroke-linejoin="round"`;
- densità ottica simile: forme chiuse di 16–18 px, dettagli interni ≥ 2 px di distanza;
- dimensioni d'uso 16 (default), 14 (controlli compatti), 18–24 (stati vuoti);
- `aria-hidden` sull'icona; il nome accessibile sta sul pulsante.

Ogni pulsante solo icona usa `IconButton`, che imposta `aria-label`, `aria-keyshortcuts` e il tooltip (`data-tip` + `data-kbd`). Il tooltip compare dopo 400 ms al passaggio del mouse o subito al focus da tastiera, mostra nome e scorciatoia (⌘/⌥/⇧ su Mac) e non intercetta i clic. Un test E2E verifica che nessun pulsante icona sia senza nome.

## Responsive

| Larghezza | Comportamento                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------ |
| ≥ 1480    | tutto visibile                                                                                                           |
| ≤ 1400    | schede con sola icona tranne quella attiva                                                                               |
| ≤ 1180    | pannelli laterali più stretti, barra della pianta su due righe se serve, riepilogo PDF a colonna stretta                 |
| ≤ 900     | libreria e proprietà diventano fogli sopra la pianta; riepilogo PDF sopra le opzioni                                     |
| ≤ 640     | barra di navigazione in basso scorrevole, niente barra di stato, titolo nascosto: consultazione e spostamento tra pagine |

## Strumenti di verifica

- `npm run check:contrast` (con `npx vite preview --port 4173` attivo): controlla il contrasto di tutto il testo visibile in ogni pagina, nei due temi.
- `npm run screenshots`: rigenera `docs/screenshots/redesign/`.
- `npm run check:size` (dopo `npm run build`): somma in gzip il primo caricamento (JS e CSS di `index.html`, dizionario della lingua, catalogo dei modelli) e sopra i 250 kB stampa un avviso senza fallire (con `--strict` fallisce). Gira anche in CI (decisione 63).
