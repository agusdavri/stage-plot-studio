// Controllo del budget di peso al primo caricamento (decisione 54).
// Somma in gzip i file che il browser scarica prima del primo disegno:
// quelli collegati da dist/index.html (JS, modulepreload, CSS), il dizionario
// della lingua più pesante e il catalogo dei modelli (attesi all'avvio).
// Sopra BUDGET_KB stampa un avviso; per ora non blocca (decisione 54, aggiornamento):
// esce con errore solo con `--strict`. Da lanciare dopo `npm run build`.
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

export const BUDGET_KB = 250;

const dist = new URL('../dist/', import.meta.url).pathname;
const assets = join(dist, 'assets');
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const files = readdirSync(assets);

const gz = (f) => gzipSync(readFileSync(join(assets, f)), { level: 9 }).length / 1000;
const linked = [...html.matchAll(/(?:src|href)="\.?\/?assets\/([^"]+\.(?:js|css))"/g)].map((m) => m[1]);
const dict = files
  .filter((f) => /^(it|en)-[\w-]+\.js$/.test(f))
  .map((f) => [f, gz(f)])
  .sort((a, b) => b[1] - a[1])[0];
const models = files.filter((f) => /^modelsChunk-[\w-]+\.js$/.test(f));

const rows = [...linked.map((f) => [f, gz(f)]), ...(dict ? [dict] : []), ...models.map((f) => [f, gz(f)])];
const total = rows.reduce((s, [, kb]) => s + kb, 0);
for (const [f, kb] of rows) console.log(`${kb.toFixed(1).padStart(7)} kB  ${f}`);
console.log(`${total.toFixed(1).padStart(7)} kB  primo caricamento (gzip), budget ${BUDGET_KB} kB`);
if (total > BUDGET_KB) {
  const msg = `Budget superato di ${(total - BUDGET_KB).toFixed(1)} kB: rendi lazy il codice che non serve al primo disegno.`;
  // In GitHub Actions l'avviso compare nel riepilogo della CI senza farla fallire.
  console.log(process.env.GITHUB_ACTIONS ? `::warning title=Budget di peso::${msg}` : `Avviso: ${msg}`);
  if (process.argv.includes('--strict')) process.exit(1);
}
