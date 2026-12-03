/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Base path: GitHub Pages serve il sito sotto /<nome-repo>/
const base = process.env.BASE_PATH ?? './';

/**
 * Service worker scritto a mano (nessuna dipendenza): a fine build genera
 * `sw.js` con l'elenco di tutti i file prodotti, così dopo la prima visita
 * l'app funziona anche offline, compresi 3D e PDF. Il nome della cache
 * cambia a ogni build e le versioni vecchie vengono eliminate.
 */
function offline(): Plugin {
  return {
    name: 'sps-offline',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      const statics = ['./', 'favicon.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
      const list = [...statics, ...files.filter((f) => f !== 'index.html')];
      const version = createHash('sha1').update(files.sort().join('|')).digest('hex').slice(0, 10);
      const src = readFileSync(new URL('./scripts/sw-template.js', import.meta.url), 'utf8')
        .replace('__VERSION__', version)
        .replace('__FILES__', JSON.stringify(list));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

export default defineConfig({
  base,
  plugins: [preact(), offline()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          // condiviso tra app e jspdf: deve restare fuori dal chunk PDF (caricato on demand)
          if (id.includes('node_modules/fflate')) return 'fflate';
          if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) return 'runtime';
          if (
            id.includes('node_modules/jspdf') ||
            id.includes('svg2pdf') ||
            id.includes('html2canvas') ||
            id.includes('dompurify') ||
            id.includes('canvg')
          )
            return 'jspdf';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
  },
});
