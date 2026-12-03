# Sistema visivo

Regole introdotte dal redesign di dicembre 2026. I valori sono in `src/styles.css` (`:root` per il tema scuro, `:root[data-theme='light']` per il chiaro): nei componenti non si scrivono colori, dimensioni di testo, raggi o spaziature a mano.

## Token

| Gruppo     | Token                                                                        | Valori                             | Uso                                                                                                                          |
| ---------- | ---------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Testo      | `--t-xs/sm/md/lg/xl`                                                         | 11 / 12 / 13 / 15 / 18 px          | didascalie e badge / controlli compatti e tabelle / testo base / titoli di sezione e dialoghi / titoli di pagina e risultati |
| Peso       | `--w-regular/medium/bold`                                                    | 400 / 500 / 600                    |                                                                                                                              |
| Spaziatura | `--s-half`, `--s-1`…`--s-10`                                                 | 2, 4, 8, 12, 16, 20, 24, 32, 40 px | base 4 px; utility `mt-*`, `mb-*`, `gap-*`, `p-*`                                                                            |
| Raggi      | `--r-sm/md/lg`                                                               | 4 / 6 / 10 px                      | badge e kbd / controlli e voci di menu / schede, dialoghi, pannelli fluttuanti                                               |
| Altezze    | `--ctl-h`, `--ctl-h-sm`, `--bar-h`                                           | 32 / 28 / 48 px                    | controlli, controlli compatti, barra superiore                                                                               |
| Superfici  | `--bg`, `--bg-1`…`--bg-4`                                                    |                                    | fondo, pannelli e schede, campi e pulsanti, hover, premuto                                                                   |
| Testo      | `--fg`, `--fg-2`, `--fg-3`                                                   |                                    | primario, secondario, terziario: tutti AA (≥ 4,5:1) sulle superfici                                                          |
| Accento    | `--accent`, `--accent-fg`, `--accent-text`, `--accent-soft`, `--accent-line` | ambra invariata                    | riempimento del pulsante primario, testo sopra l'accento, accento usato come testo (AA), sfondi e bordi tenui                |
| Semantici  | `--danger`, `--warn`, `--ok`, `--info` + `-text` + `-soft`                   |                                    | indicatore pieno, testo AA, sfondo tenue                                                                                     |
| Focus      | `--focus`, `--focus-ring`                                                    | doppio anello 2 + 2 px             | visibile su qualsiasi superficie, anche dentro tabelle e su pulsanti accento                                                 |

Stati dei controlli: hover `--bg-3`, premuto `--bg-4` o `aria-pressed` (neutro, non accento), disabilitato opacità 0,45 e cursore "not-allowed", focus solo con `:focus-visible`.

## Gerarchia

- Una sola azione primaria (`.btn.primary`) per schermata: "Esporta" nella barra superiore, "Scarica PDF" nella pagina Esporta, "+ Canale" in Canali, "Patch automatico" in Patch, "Aggiungi mix" in Monitor.
- Azioni secondarie raggruppate in menu a tendina (`Dropdown`) o popover; azioni avanzate in sezioni comprimibili (`details.section`) chiuse di default.
- Ogni pagina comincia con `PageHead`: titolo, una frase che dice a cosa serve, azioni a destra.
- Ogni lista vuota usa `Empty`: icona, cosa manca, cosa fare, pulsante per farlo.
- Le unità sono suffissi dentro il campo (`.unit-input`), mai tra parentesi nelle etichette. Etichette in frase normale, non in maiuscolo (il maiuscoletto resta solo per le intestazioni di sezione dei pannelli).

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
| ≤ 1360    | schede con sola icona tranne quella attiva                                                                               |
| ≤ 1180    | pannelli laterali più stretti, barra della pianta su due righe se serve, riepilogo PDF a colonna stretta                 |
| ≤ 900     | libreria e proprietà diventano fogli sopra la pianta; riepilogo PDF sopra le opzioni                                     |
| ≤ 640     | barra di navigazione in basso scorrevole, niente barra di stato, titolo nascosto: consultazione e spostamento tra pagine |

## Strumenti di verifica

- `npm run check:contrast` (con `npx vite preview --port 4173` attivo): controlla il contrasto di tutto il testo visibile in ogni pagina, nei due temi.
- `npm run screenshots`: rigenera `docs/screenshots/redesign/`.
