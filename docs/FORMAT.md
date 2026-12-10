# Formato file `.spstudio`

Un file `.spstudio` è un documento **JSON compresso con gzip** (estensione `.spstudio`, MIME `application/gzip`). Decompresso è identico all'export JSON. L'app apre anche JSON non compresso, XML e il viewer HTML esportato (che contiene il JSON in `<script id="spstudio-data">`).

Unità: metri, gradi, watt, chilogrammi. Date in ISO 8601.

## Versionamento

```json
{ "format": "spstudio", "schemaVersion": 1, ... }
```

- `format` deve valere `"spstudio"`.
- `schemaVersion` è un intero. All'apertura il file passa per le **migrazioni** (`src/model/migrate.ts`) dalla sua versione a quella corrente, poi viene **validato con Zod** (`src/model/schema.ts`). I campi mancanti ricevono i valori predefiniti; gli errori sono mostrati con il percorso del campo.
- Un file con versione più recente di quella supportata viene rifiutato con un messaggio chiaro, mai aperto a metà.
- Migrazione esistente: versione 0 (prototipo: `items` invece di `objects`, senza livelli) → 1.

## Struttura

```
Project
├─ format, schemaVersion, id, createdAt, updatedAt
├─ meta        titolo, artista, evento, data, venue, città, organizzatore,
│              contacts[], schedule{getIn,soundcheck,doors,show,curfew,getOut},
│              docVersion, revisions[], notes, logo? (data URL)
├─ settings    scribbleMax, consoleModel, temperatureC, units
├─ rider       pa, foh, monitors, lights, video, backline, power, hospitality,
│              safety, crew, setupMinutes, teardownMinutes, soundcheckMinutes,
│              voltage, powerFactor
├─ customItems[]  elementi di libreria personalizzati
├─ checklists  { load[], setup[], soundcheck[] }  ciascuno {text, done}
├─ activeSceneId
└─ scenes[]    (almeno una)
   ├─ id, name, kind (main|second|side|foh|video|backline|other), notes
   ├─ stage     shape (rect|L|modular|semicircle|thrust), width, depth, height,
   │            wings, backdrop, proscenium, pit, stairs, ramp, cutWidth, cutDepth,
   │            cutSide, thrustWidth, thrustLength, moduleW, moduleD, fohDistance, color
   ├─ grid      size, snap, visible, guides
   ├─ layers[]  { id, visible, locked }  id ∈ stage|audio|lights|video|backline|safety|power|cables|notes
   ├─ objects[] SceneObject
   ├─ channels[] Channel
   ├─ outputs[]  Output
   ├─ stageboxes[] Stagebox
   └─ views[]   viste 3D salvate { id, name, position[3], target[3], fov, ortho }
```

### Coordinate

- Pianta: `x` verso destra del disegno (negativo = _stage right_), `y` dal fondale (0) verso il pubblico; il bordo palco è a `y = stage.depth`.
- `z` è la quota del piano d'appoggio dell'oggetto rispetto al palco (o alla pedana sotto di esso), `h` l'altezza propria.
- `rotation` in gradi, orario.
- 3D: `x → x`, `y (pianta) → z`, altezza `→ y`.

### SceneObject

| Campo                                      | Tipo                                                                           | Note                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `id`                                       | string                                                                         | univoco nella scena                                                         |
| `kind`                                     | `item` \| `text` \| `arrow` \| `dimension` \| `callout` \| `cable` \| `legend` |                                                                             |
| `type`                                     | string                                                                         | id dell'elemento di libreria (es. `mic-sm58`, `wedge-12`) o `custom:<id>`   |
| `label`                                    | string                                                                         | etichetta mostrata (vuota = nome di libreria)                               |
| `x`, `y`, `z`, `w`, `d`, `h`, `rotation`   | number                                                                         | metri / gradi                                                               |
| `layer`                                    | LayerId                                                                        |                                                                             |
| `locked`, `hidden`                         | boolean                                                                        |                                                                             |
| `groupId`                                  | string?                                                                        | oggetti con lo stesso valore formano un gruppo                              |
| `color`                                    | string?                                                                        | colore esadecimale                                                          |
| `points`                                   | {x,y}[]?                                                                       | frecce, quote, cavi, richiami                                               |
| `text`, `fontSize`                         |                                                                                | annotazioni                                                                 |
| `person`                                   | {name, role, instrument, notes}?                                               | musicisti e tecnici                                                         |
| `performer`                                | string?                                                                        | strumenti: chi lo suona in 3D (stesso nome = stessa persona, `-` = nessuno) |
| `model`, `mixNumber`, `powerW`, `weightKg` |                                                                                |                                                                             |
| `phase`                                    | `auto` \| `L1` \| `L2` \| `L3`                                                 | assegnazione di fase                                                        |
| `owned`                                    | `own` \| `rental` \| `venue`                                                   | provenienza                                                                 |
| `cableType`, `notes`                       | string?                                                                        |                                                                             |

### Channel

Il numero di canale è la posizione nell'array (+1). `consoleInput = 0` significa "uguale al numero di canale".

| Campo                                                  | Tipo                                           |
| ------------------------------------------------------ | ---------------------------------------------- |
| `id`, `name`, `source`, `mic`, `stand`                 | string                                         |
| `phantom`, `pad`, `polarity`, `stereoLink`, `wireless` | boolean                                        |
| `hpf`                                                  | number (Hz, 0 = spento)                        |
| `gain`, `insert`, `group`, `color`, `notes`            | string                                         |
| `monitorMixes`                                         | id delle uscite che contengono il canale       |
| `patch`                                                | `{ stageboxId, port }` (port 0 = non patchato) |
| `consoleInput`                                         | intero                                         |
| `objectId`                                             | oggetto in pianta che ha generato il canale    |

### Output

`kind` ∈ `wedge, iem, sidefill, drumfill, aux, matrix, paL, paR, sub, frontfill, outfill, delay, rec, stream`.
Campi: `id, name, destination, stereo, patch{stageboxId,port}, consoleOut, listenerId?, objectIds[], requests, standardRequests[], content[{channelId, level: '+'|'++'|'+++'|'-'|'ref'}], notes`.

Chiavi di `standardRequests`: `own_voice, lead_vox, guitars, bass, keys, kick, snare, drums, click, playback, talkback, little_of_all`.

### Stagebox

`id, name, inputs, outputs, location, objectId?, kind (stagebox|subsnake|splitter|console|multicore)`.

## Export alternativi

- **JSON**: lo stesso oggetto, indentato.
- **XML**: radice `<spstudio schemaVersion="1">`; ogni valore ha l'attributo `t` (`s` stringa, `n` numero, `b` booleano, `z` null, `a` array con elementi `<item>`, `o` oggetto). La conversione è senza perdite.
- **Link di condivisione**: `#view=` + JSON compresso (deflate) in base64url, logo escluso. Avviso sopra 8 000 caratteri, blocco sopra 60 000.

## Compatibilità

Le versioni future dell'app aggiungeranno migrazioni: i file vecchi restano apribili. Non modificare `schemaVersion` a mano.
