/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// Base path: GitHub Pages serve il sito sotto /<nome-repo>/
const base = process.env.BASE_PATH ?? './';

export default defineConfig({
  base,
  plugins: [preact()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          if (
            id.includes('node_modules/jspdf') ||
            id.includes('svg2pdf') ||
            id.includes('html2canvas') ||
            id.includes('dompurify') ||
            id.includes('canvg')
          )
            return 'pdf';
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
