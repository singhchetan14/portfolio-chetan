/*
 * The one place to set the live address of the site.
 *
 * Set SITE_URL to your real domain, with a trailing slash, for example
 *   SITE_URL=https://chetansingh.com.np/
 * either as an environment variable when building (Cloudflare Pages:
 * Settings → Environment variables), or by editing the fallback below.
 * It feeds the canonical links, Open Graph tags, sitemap.xml and robots.txt.
 *
 * CF_ANALYTICS_TOKEN (optional) turns on Cloudflare Web Analytics.
 * Copy the token from Cloudflare → Web Analytics → your site → "Manage site".
 */
const raw = process.env.SITE_URL || 'https://singhchetan14.github.io/portfolio-chetan/';

export const site = {
  url: raw.endsWith('/') ? raw : `${raw}/`,
  name: 'Chetan Singh',
  analyticsToken: process.env.CF_ANALYTICS_TOKEN || '',
  pages: [
    { path: '', priority: '1.0' },
    { path: 'resume/', priority: '0.8' },
  ],
};
