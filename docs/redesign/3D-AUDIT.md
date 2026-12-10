# Vista 3D: audit e rifacimento (dicembre 2026)

Base: `main` @ a11262e. Screenshot in `docs/screenshots/3d/before` e `docs/screenshots/3d/after`
(scala 2, progetto d'esempio, rigenerabili con `node scripts/shots3d.mjs <cartella>` e `npx vite preview --port 4173` attivo).

## Cosa sembrava amatoriale (prima)

1. **Primitive nude.** Ogni oggetto era un box, un cilindro o una capsula: batteria = cilindri rosa senza cerchi, tiranti né aste; persone = capsula + sfera con un cono per naso.
2. **Copie riscalate.** Ampli, casse, rack, spie, sub e side fill erano lo stesso box con proporzioni diverse; nessuna griglia, manopola o maniglia.
3. **Materiali piatti.** Un solo `MeshStandardMaterial` per categoria, stessa rugosità ovunque: cromo, legno, tolex e plastica erano indistinguibili.
4. **Contorni neri da CAD.** Gli spigoli disegnati a linea davano un aspetto da schema tecnico, non da pre-produzione.
5. **Luce generica.** Emisfero + direzionale con ombre dure e acne, nessuna mappa d'ambiente, nessun tone mapping: metalli spenti e neri impastati.
6. **Palco senza dettagli.** Blocco grigio uniforme, scale a gradoni pieni, nessun bordo, fondale o quinte.
7. **PA e side fill come blocchi blu.** Line array senza moduli né curvatura, nessun bumper o catena.
8. **Fasci luce opachi.** Coni gialli pieni che coprivano chi stava sotto.
9. **Etichette sproporzionate.** In primo piano coprivano mezzo schermo; da lontano illeggibili.
10. **Immagini del PDF slavate.** Stessa resa della vista, senza AO né ombre morbide: piatte su carta.

## Cosa è cambiato

- **Resa:** `RoomEnvironment` + `PMREMGenerator`, ACES Filmic, sRGB, ombre PCF morbide (raggio + campioni) con bias e normal bias tarati, GTAO attivabile (acceso in Presentazione e nelle immagini del PDF), luci di scena opzionali.
- **Materiali:** 40 materiali PBR condivisi in cache (`src/three/kit/materials.ts`) e texture procedurali su canvas (`kit/textures.ts`): griglie in tessuto e metallo forato, tolex, piatti con anelli di tornitura, pedana in legno a pannelli 2×1 m, moquette, velluto, pixel del LED wall, tasti. Nessun file binario.
- **Modelli:** una funzione per famiglia in `src/three/models/` (batteria e percussioni, backline e tastiere, chitarre e fiati, microfoni e aste, audio e PA, rigging e luci, persone, palco e arredi, video/corrente/sicurezza/logistica). Il modello si sceglie dal simbolo della pianta, poi dalla categoria; nessun campo nuovo nel modello dati.
- **Prestazioni:** geometrie e materiali condivisi, raggruppati in `InstancedMesh` (`instancing.ts`); in Bozza niente smussi, meno segmenti e niente AO.
- **Interfaccia:** qualità Auto/Bozza/Bella/Presentazione (Auto misura la fluidità e sceglie), inquadrature Regia FOH, Pubblico, Dall'alto e Dalla batteria con transizione morbida (rispetta "riduci movimento").

## Pesi (gzip)

| Chunk                            | Prima    | Dopo     |
| -------------------------------- | -------- | -------- |
| `three` (Three.js + costruzione) | 162,3 kB | 176,2 kB |
| `offscreen` (modelli, PDF, GLB)  | 5,5 kB   | 35,8 kB  |
| `View3D`                         | 3,0 kB   | 4,3 kB   |
| Primo caricamento (senza 3D)     | 149,3 kB | 149,3 kB |

Il 3D si carica solo aprendo la scheda 3D o esportando: il primo caricamento non cambia.

## Fluidità

Scena d'esempio + 120 oggetti del catalogo, qualità Bella: 569 draw call, 3.993 istanze, ~541.000 triangoli
(`docs/screenshots/3d/after/fps.json`). Nel container di verifica Chromium usa SwiftShader (rendering software,
nessuna GPU): 1,5 fps a 2880×1800, un valore che non rappresenta un portatile. La misura su un dispositivo reale si
fa dalla console con `__stageio3d.addStress(120); __stageio3d.setQuality('good'); await __stageio3d.measureFps(5000)`.
