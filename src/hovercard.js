/*
 * Profile preview cards for the social links (GitHub, LinkedIn, email, résumé).
 * Shown on mouse hover and keyboard focus; touch taps go straight to the link.
 * One card element is reused and moved, so this stays cheap.
 */
import { copyText, toast } from './shared.js';

const GH_USER = 'singhchetan14';
const EMAIL = 'chetansingh206111@gmail.com';

let ghStats = null;
let ghPromise = null;
function loadGitHub() {
  if (ghPromise) return ghPromise;
  ghPromise = fetch(`https://api.github.com/users/${GH_USER}`, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((u) => {
      ghStats = u;
      return u;
    })
    .catch(() => null);
  return ghPromise;
}

const fmt = (n) => (n == null ? '–' : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

const ICON = (id) => `<svg class="i"><use href="#i-${id}" /></svg>`;

const templates = {
  github: () => {
    const u = ghStats;
    return `
      <div class="hc-banner hc-banner-gh"></div>
      <div class="hc-body">
        <div class="hc-row">
          <span class="hc-avatar initials">CS<img src="https://avatars.githubusercontent.com/${GH_USER}?s=112" alt="" width="56" height="56" decoding="async" onerror="this.remove()" /><span class="hc-badge">${ICON('github')}</span></span>
          <a class="hc-cta" href="https://github.com/${GH_USER}" target="_blank" rel="noopener">Follow on GitHub</a>
        </div>
        <p class="hc-name">${u?.name ? escapeHtml(u.name) : 'Chetan Singh'}</p>
        <p class="hc-handle mono">@${GH_USER}</p>
        <p class="hc-bio">${u?.bio ? escapeHtml(u.bio) : 'Cyber security student. Networking, Linux servers and web technologies.'}</p>
        <div class="hc-stats">
          <span><b data-gh="public_repos">${fmt(u?.public_repos)}</b><i>REPOS</i></span>
          <span><b data-gh="followers">${fmt(u?.followers)}</b><i>FOLLOWERS</i></span>
          <span><b data-gh="following">${fmt(u?.following)}</b><i>FOLLOWING</i></span>
        </div>
      </div>`;
  },
  linkedin: () => `
      <div class="hc-banner hc-banner-li"></div>
      <div class="hc-body">
        <div class="hc-row">
          <span class="hc-avatar initials">CS<span class="hc-badge">${ICON('linkedin')}</span></span>
          <a class="hc-cta" href="https://www.linkedin.com/in/chetan-singh-970084353" target="_blank" rel="noopener">Connect</a>
        </div>
        <p class="hc-name">Chetan Singh</p>
        <p class="hc-handle mono">in/chetan-singh-970084353</p>
        <p class="hc-bio">Cyber Security student at Herald College Kathmandu. Open for internship or job.</p>
        <div class="hc-stats">
          <span><b>Kathmandu</b><i>LOCATION</i></span>
          <span><b>Final year</b><i>BSC (HONS)</i></span>
        </div>
      </div>`,
  instagram: () => `
      <div class="hc-banner hc-banner-ig"></div>
      <div class="hc-body">
        <div class="hc-row">
          <span class="hc-avatar initials">CS<span class="hc-badge">${ICON('instagram')}</span></span>
          <a class="hc-cta" href="https://www.instagram.com/chetan_singh_thakuri" target="_blank" rel="noopener">Follow</a>
        </div>
        <p class="hc-name">Chetan Singh</p>
        <p class="hc-handle mono">@chetan_singh_thakuri</p>
        <p class="hc-bio">Say hi on Instagram.</p>
      </div>`,
  mail: () => `
      <div class="hc-body hc-mail">
        <p class="hc-kicker mono">EMAIL · DIRECT</p>
        <p class="hc-name">${EMAIL}</p>
        <p class="hc-bio">For internships, junior roles or a quick question.</p>
        <div class="hc-actions">
          <button class="hc-cta ghost" type="button" data-copy>${ICON('copy')}Copy</button>
          <a class="hc-cta" href="mailto:${EMAIL}?subject=Internship%20%2F%20job%20opportunity">${ICON('send')}Write email</a>
        </div>
      </div>`,
  resume: () => `
      <div class="hc-body hc-resume">
        <div class="hc-paper" aria-hidden="true">
          <b>Chetan Singh</b><i></i><i class="w80"></i><i class="w60"></i><hr /><i></i><i class="w70"></i><i class="w90"></i><hr /><i class="w50"></i><i></i>
        </div>
        <div>
          <p class="hc-kicker mono">FILE 01 · 1 PAGE · PDF</p>
          <p class="hc-name">Résumé</p>
          <p class="hc-bio">The one-page version, with a direct PDF download.</p>
          <a class="hc-cta" href="resume/">Open résumé ${ICON('arrow-ur')}</a>
        </div>
      </div>`,
};

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function initHoverCards() {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const card = document.createElement('div');
  card.className = 'hovercard';
  card.setAttribute('role', 'tooltip');
  card.id = 'hovercard';
  document.body.appendChild(card);

  let anchor = null;
  let showT = 0;
  let hideT = 0;

  function place() {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    let left = r.left + r.width / 2 - cw / 2;
    left = Math.max(12, Math.min(innerWidth - cw - 12, left));
    let top = r.top - ch - 12;
    let below = false;
    if (top < 12) {
      top = r.bottom + 12;
      below = true;
    }
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
    card.style.setProperty('--origin-x', `${r.left + r.width / 2 - left}px`);
    card.classList.toggle('below', below);
  }

  function show(el) {
    clearTimeout(hideT);
    if (anchor === el && card.classList.contains('open')) return;
    anchor = el;
    const kind = el.dataset.card;
    card.dataset.kind = kind;
    card.innerHTML = templates[kind]();
    el.setAttribute('aria-describedby', 'hovercard');
    if (kind === 'github' && !ghStats) {
      loadGitHub().then((u) => {
        if (u && anchor === el) {
          card.innerHTML = templates.github();
          place();
        }
      });
    }
    place();
    card.classList.remove('open');
    void card.offsetWidth; // restart the entrance transition
    card.classList.add('open');
  }

  function hide(now = false) {
    clearTimeout(showT);
    clearTimeout(hideT);
    hideT = setTimeout(
      () => {
        card.classList.remove('open');
        anchor?.removeAttribute('aria-describedby');
        anchor = null;
      },
      now ? 0 : 160,
    );
  }

  document.querySelectorAll('[data-card]').forEach((el) => {
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !fine.matches) return;
      clearTimeout(showT);
      clearTimeout(hideT);
      // Warm the GitHub data the moment the pointer arrives.
      if (el.dataset.card === 'github') loadGitHub();
      showT = setTimeout(() => show(el), card.classList.contains('open') ? 0 : 140);
    });
    el.addEventListener('pointerleave', () => hide());
    el.addEventListener('focus', () => {
      if (el.matches(':focus-visible')) show(el);
    });
    el.addEventListener('blur', () => hide());
  });

  card.addEventListener('pointerenter', () => clearTimeout(hideT));
  card.addEventListener('pointerleave', () => hide());
  card.addEventListener('click', async (e) => {
    if (e.target.closest('[data-copy]')) {
      const ok = await copyText(EMAIL);
      toast(ok ? 'Email copied to clipboard' : EMAIL);
    }
  });
  addEventListener('keydown', (e) => e.key === 'Escape' && hide(true));
  addEventListener('scroll', () => anchor && place(), { passive: true });
}
