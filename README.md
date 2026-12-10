# Chetan Singh · Portfolio

Personal site of Chetan Singh, final-year BSc (Hons) Cyber Security student at Herald College Kathmandu (University of Wolverhampton).

Built from the "Final — Minimal" Figma design with Vite and plain JavaScript and CSS. No framework, no runtime dependencies.

- **Homepage**: pinned profile card and index, live Kathmandu clock, live GitHub contributions, social preview cards on hover, scroll reveals, light and dark themes.
- **Résumé** (`/resume/`): document viewer with a short boot sequence, zoom, print, copy link and a PDF download (`public/chetan-singh.pdf`).
- **Packet Run**: an original one-tap endless runner on a canvas. It is only downloaded when the visitor gets close to it and starts when they press Play.

## Develop

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # outputs dist/
npm run preview   # serve the production build
```

The build uses a relative base path, so the same `dist/` works at a domain root (Cloudflare Pages) and under `/portfolio/` (GitHub Pages).

## Deploy

- **GitHub Pages**: `.github/workflows/deploy.yml` builds and publishes on every push to `main`. In the repository settings, set Pages → Source to "GitHub Actions". The site is then served at `https://singhchetan14.github.io/chetan-portfolio/`.
- **Cloudflare Pages**: connect the repository with build command `npm run build` and output directory `dist`, or upload a built `dist/` folder directly.

## Updating the résumé PDF

The PDF is the print version of `/resume/`. After changing the résumé content, open `/resume/`, print to PDF (A4, no margins) and save it as `public/chetan-singh.pdf`.
