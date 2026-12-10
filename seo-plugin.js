// Build-time SEO: canonical and social URLs, JSON-LD, font preloads,
// optional Cloudflare Web Analytics, robots.txt and sitemap.xml.
import { site } from './site.config.js';

const PRELOAD_FONTS = ['geist-latin-wght-normal', 'geist-mono-latin-wght-normal'];

export function seo() {
  return {
    name: 'portfolio-seo',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const depth = (ctx.path.match(/\//g) || []).length - 1; // /index.html → 0, /resume/index.html → 1
        const rel = depth > 0 ? '../'.repeat(depth) : './';
        let out = html.replaceAll('%SITE_URL%', site.url);

        const tags = [];
        if (ctx.bundle) {
          for (const file of Object.keys(ctx.bundle)) {
            if (PRELOAD_FONTS.some((f) => file.includes(`${f}-`)) && file.endsWith('.woff2')) {
              tags.push(`<link rel="preload" href="${rel}${file}" as="font" type="font/woff2" crossorigin />`);
            }
          }
        }
        if (site.analyticsToken) {
          tags.push(
            `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${site.analyticsToken}"}'></script>`,
          );
        }
        return out.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`);
      },
    },
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10);
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${site.url}sitemap.xml\n`,
      });
      const urls = site.pages
        .map(
          (p) =>
            `  <url>\n    <loc>${site.url}${p.path}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${p.priority}</priority>\n  </url>`,
        )
        .join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
}
