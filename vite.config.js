import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { seo } from './seo-plugin.js';

// Relative base: the same build works at a domain root (Cloudflare Pages)
// and under /portfolio-chetan/ (GitHub Pages). Set the live URL in site.config.js.
export default defineConfig({
  base: './',
  plugins: [seo()],
  build: {
    target: 'es2020',
    cssMinify: true,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        resume: resolve(import.meta.dirname, 'resume/index.html'),
      },
    },
  },
});
