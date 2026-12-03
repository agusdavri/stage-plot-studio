# Audit dell'interfaccia (prima del redesign)

Data: 2 dicembre 2026. Base: `main` @ 6e90333. Screenshot di partenza presi a 1440, 1024 e 390 px.

## Trasversali

- **Nessun sistema di token.** Solo colori e un `--radius` sono variabili. In `styles.css` ci sono 11 dimensioni di testo diverse (10 → 20 px, anche 10.5/11.5/12.5/13.5), 9 raggi diversi (2 → 20 px più 999px), spaziature arbitrarie (3, 5, 7, 11, 11.5 px) e 38 colori esadecimali scritti a mano. Nei componenti ci sono ~140 attributi `style=` inline.
- **Contrasto.** In tema chiaro l'accento `#d97706` usato come testo (tab attiva, valori dei calcoli, link) su bianco è ~3:1, sotto AA. `--fg-3` (`#8a929d` su `#f4f5f7`) è ~3:1 ed è usato per testi informativi (conteggi, suggerimenti, barra di stato). In tema scuro `--fg-3` `#6f7783` su `#0f1113` è ~4:1, al limite.
- **Focus.** Outline 2px accento con offset 1px: dentro le tabelle e sui pulsanti accento non si vede.
- **Etichette.** Molte etichette dei campi sono in MAIUSCOLETTO grigio con l'unità tra parentesi (`LARGHEZZA`, `QUOTE (PER LATO)`, `X (M)`), poco leggibili e incoerenti con i campi dove l'unità è un suffisso (`20 M`, `W`, `KG`).
- **Pulsanti solo icona** con `title` ma senza scorciatoia in metà dei casi (pannelli, griglia, guide), e il tooltip nativo compare dopo ~1 s.
- **Nessuna azione primaria per schermata.** Pulsanti tutti uguali; l'unico pieno accento è in Esporta (tre pulsanti accento sulla stessa pagina).
- **Il tour guidato** è un overlay a 6 passi: copre l'interfaccia invece di spiegarla.

## Barra superiore

- 10 schede piatte, senza raggruppamento: disegno (Pianta, 3D), audio (Canali, Patch, Monitor), documento (Progetto, Rider), strumenti (Calcoli, Controlli), uscita (Esporta) sono mescolati.
- Icone sbagliate o generiche: Monitor usa il sole (lo stesso del tema), Rider usa una cartella, Patch un link, Calcoli un righello (lo stesso dello strumento misura), Progetto un file.
- A 1024 px restano solo le icone senza etichetta; a 390 px **le schede spariscono del tutto**: non si può navigare tra le pagine.
- Menu "File" con icona hamburger: contiene anche presentazione, sola lettura, scorciatoie, tour, guida, informazioni. Lingua come `select` nella barra.
- Annulla/ripeti tra le schede e il menu, lontani dall'area di lavoro.
- Esporta (l'obiettivo finale) è una scheda come le altre, senza un'azione diretta "Esporta PDF".

## Pianta

- Pianta vuota: solo un toast grigio "Trascina elementi dalla libreria o premi Ctrl+K". Nessuna proposta concreta.
- Barra strumenti: 8 strumenti, 3 interruttori griglia, select passo, 3 interruttori pannelli tutti con lo stesso peso. Le icone griglia/aggancio/guide hanno sfondo accento come se fossero azioni primarie.
- Le viste frontale/laterale sono in sola lettura ma lo si scopre solo da un testo piccolo.
- Libreria: 596 elementi, si apre su "Persone" invece che sulle categorie più utili (strumenti, microfoni, spie); le dimensioni `0.6×0.45` senza unità; il "+" vicino alla ricerca (nuovo elemento personalizzato) non dice cosa fa.
- Pannello proprietà palco: etichette maiuscole, "Quote (per lato)" va a capo, "Buca" senza unità, "Distanza FOH" con `M` maiuscola. Livelli sempre aperti anche quando servono poco.
- Pannello canali in basso: "Apri a tutta pagina" è un link testuale; la colonna Oggetto è tagliata a sinistra.

## 3D

- Pannello laterale fluttuante sopra la scena senza titolo; "Schermo intero" va a capo. Esporta PNG/GLB dentro il pannello va bene ma "Visuale musicista" con valore `—` non spiega cosa fare.
- Suggerimento di navigazione in grigio chiaro in basso a sinistra, poco visibile.

## Canali

- Toolbar di 9 controlli su una riga: modelli, import, export, console, limite caratteri, accorcia, patch automatico. Nessuna gerarchia.
- Colonne HPF e Gain troppo strette: i valori sono tagliati (`(`, `8`). Intestazioni `48V`, `Ø` senza spiegazione.
- Stato vuoto: una riga "Nessun canale" senza pulsanti.

## Patch

- Porte con il numero ripetuto (`1` / `1 Kick In`); colori delle porte senza legenda (pieno = ingresso usato, tratteggio = uscita).
- Tre pulsanti con lo stesso peso; "Ripatcha tutto" è distruttivo ma non è distinto.
- Numero di IN/OUT in campi minuscoli senza etichetta chiara; elimina stagebox è un cestino rosso isolato.

## Monitor

- Cinque pulsanti "+ Spia / + In-ear / + Side fill / + Drum fill / + Aux" in fila: va bene, ma senza un'azione primaria e senza stato vuoto.
- Ogni mix è una scheda lunga; con 8 mix la pagina è molto lunga e non si può comprimere.
- Chip "richieste" e "contenuto" con lo stesso stile di quelli attivi/inattivi: si distinguono solo per il bordo accento.

## Progetto

- Pagina lunga senza indice; sezioni con titoli maiuscoli piccoli. Campi buoni. Logo: "Nessun logo." e pulsante sulla stessa riga.

## Rider

- Schede numeriche con etichette maiuscole su due righe; `150'` per i minuti è ambiguo.
- Due colonne non bilanciate (testi lunghi a sinistra, corrente a destra che finisce presto).

## Calcoli

- La temperatura dell'aria (che influenza 4 calcoli) è un campo piccolo in alto senza riquadro.
- Formule e risultati in monospazio accento: in tema chiaro il risultato arancione non passa AA.

## Controlli

- Filtri come badge colorati con conteggio a sinistra: sembrano etichette, non filtri.
- Stato "nessun problema" corretto ma piccolo; la scheda resta in fondo alla barra.

## Esporta

- 7 schede tutte uguali; tre pulsanti accento (PDF, .spstudio, ZIP) competono. Il PDF, l'esportazione più importante, non è in evidenza.
- Le checkbox delle sezioni PDF non danno anteprima di cosa uscirà (quante pagine).

## Dialoghi

- Benvenuto: 9 riquadri uguali; "Progetto vuoto" e "Esempio" non sono distinti dai modelli; "Tour guidato" in basso.
- Palette comandi buona; scorciatoie in un dialogo separato.

## Responsive

- 1024: proprietà larghe 270 px tolgono spazio alla pianta; le schede perdono le etichette.
- 390: niente navigazione tra pagine, libreria e proprietà sovrapposte alla pianta, pannelli che coprono tutto.

---

# Piano (15 punti)

1. **Token** in `styles.css`: spaziatura su base 4 (`--s-1`…`--s-8`), 3 raggi (`--r-sm/md/lg`), 5 dimensioni di testo (`--t-xs/sm/md/lg/xl`), 3 pesi, superfici, testo a 3 livelli con contrasto AA, colori semantici con variante "testo" AA, stati hover/active/disabled, focus ring a doppio anello. Sostituire i valori scritti a mano.
2. **Icone**: un solo standard (griglia 24, area utile 20, tratto 1.75, terminazioni e raccordi tondi, niente riempimenti). Ridisegnare quelle che stonano e aggiungere quelle per Monitor, Patch, Rider, Calcoli, Controlli, Progetto, palco, microfono, batteria, spia, ecc.
3. **Tooltip** unico (`data-tip`) con nome e scorciatoia, veloce, su tutti i pulsanti solo icona; `aria-label` ovunque.
4. **Barra superiore**: schede raggruppate (Disegno / Audio / Documento / Uscita), icone corrette, pulsante primario "Esporta PDF" sempre visibile, impostazioni (tema, lingua) nel menu "Altro".
5. **Barra della pianta**: viste come segmento, strumenti in un gruppo, griglia in un popover "Griglia", azioni sulla selezione solo quando servono, pannelli a destra.
6. **Libreria e proprietà**: categorie più utili aperte, unità visibili, etichette in frase normale con unità come suffisso, sezioni comprimibili.
7. **Stati vuoti**: pianta vuota con "Trascina uno strumento dalla Libreria" e 3 elementi suggeriti cliccabili; stati vuoti con azione per canali, patch, monitor, controlli, contatti.
8. **Rimozione del tour** (`Tour.tsx`, voce di menu, comando palette, pulsante nel benvenuto, attributi `data-tour`, testi IT/EN), sostituito da hint brevi nel punto d'uso.
9. **Canali**: azione primaria "+ Canale", import/export in un menu, console e scribble strip in un gruppo, colonne con larghezze leggibili e intestazioni con tooltip.
10. **Patch e Monitor**: legenda, porte senza numeri ripetuti, azioni distruttive separate, mix comprimibili, stato vuoto.
11. **Progetto, Rider, Calcoli, Controlli**: intestazione di pagina unica (titolo, descrizione, azione primaria), unità nelle schede numeriche, filtri dei controlli come segmento.
12. **Esporta**: scheda PDF in evidenza con riepilogo pagine, una sola azione primaria, gli altri formati raggruppati.
13. **Benvenuto**: tre scelte principali grandi (vuoto, esempio, apri) e modelli sotto, nessun richiamo al tour.
14. **Responsive**: a 1024 pannelli più stretti e schede con etichette brevi; a 390 barra di navigazione in basso scorrevole, pannelli come fogli, pianta in consultazione.
15. **Verifica**: lint, test, build, E2E (selettori aggiornati senza togliere controlli), bundle < 150 kB, screenshot in `docs/screenshots/redesign/`, contrasto AA, tastiera, test "primo utilizzo", aggiornamento di DECISIONS.md e PROGRESS.md.
