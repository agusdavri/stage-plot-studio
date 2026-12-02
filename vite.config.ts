/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Base path: GitHub Pages serve il sito sotto /<nome-repo>/
const base = process.env.BASE_PATH ?? './';

export default defineConfig({
  base,
  plugins: [preact()],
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
