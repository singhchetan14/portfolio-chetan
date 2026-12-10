import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Relative base: the same build works on GitHub Pages (/portfolio/) and at a Cloudflare Pages root.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    cssMinify: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        resume: resolve(import.meta.dirname, 'resume/index.html'),
      },
    },
  },
});
