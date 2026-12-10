# Chetan Singh · Portfolio

Personal site of Chetan Singh, final-year BSc (Hons) Cyber Security student at Herald College Kathmandu (University of Wolverhampton).

Built from the "Final — Minimal" Figma design with Vite and plain JavaScript and CSS. No framework, no runtime dependencies.

- **Homepage**: pinned profile card and index, live Kathmandu clock, live GitHub contributions, social preview cards on hover, scroll reveals, light and dark themes.
- **Résumé** (`/resume/`): document viewer with a short boot sequence, zoom, print, copy link and a PDF download (`public/chetan-singh.pdf`).
- **Packet Run**: an original one-tap endless runner on a canvas, with firewalls, malware bugs, route trees, rogue servers and viruses to jump. It is only downloaded when the visitor gets close to it and starts when they press Play.

## Develop

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # outputs dist/
npm run preview   # serve the production build
```

The build uses a relative base path, so the same `dist/` works at a domain root (Cloudflare Pages) and under `/portfolio/` (GitHub Pages).

## Set the site address (do this first)

Everything that needs the full address (canonical links, social previews, `sitemap.xml`, `robots.txt`, structured data) reads one value: `SITE_URL` in `site.config.js`.

- **Cloudflare Pages (Git build):** Settings → Environment variables → add `SITE_URL` = `https://your-domain/` (with the trailing slash), then redeploy.
- **Uploading a zip:** edit the fallback URL in `site.config.js`, run `npm run build`, and upload `dist/`.
- Optional: add `CF_ANALYTICS_TOKEN` (Cloudflare → Web Analytics → your site) to turn on privacy-friendly analytics.

## Deploy

- **Cloudflare Pages:** build command `npm run build`, output directory `dist`. `404.html` and `_headers` (long caching for `/assets/`) are picked up automatically.
- **GitHub Pages:** `.github/workflows/deploy.yml` builds and publishes when run by hand from the Actions tab. In the repository settings, set Pages → Source to "GitHub Actions". The site is then served at `https://singhchetan14.github.io/portfolio-chetan/`.

## Getting found on Google

1. Open [Google Search Console](https://search.google.com/search-console), add the domain as a property and verify it (for a Cloudflare domain, the DNS TXT record option takes a minute).
2. Under Sitemaps, submit `https://your-domain/sitemap.xml`.
3. Use URL Inspection on the homepage and click "Request indexing".
4. Put the site link in your GitHub profile, LinkedIn (Contact info → Website) and Instagram bio. Links from those profiles, plus the `sameAs` links in the page's structured data, tie the name "Chetan Singh" to this site.

Indexing usually takes a few days to a couple of weeks.

## Updating the résumé PDF

The PDF is the print version of `/resume/`. After changing the résumé content, open `/resume/`, print to PDF (A4, no margins) and save it as `public/chetan-singh.pdf`.
