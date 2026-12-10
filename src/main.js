import './styles/base.css';
import './styles/home.css';
import { initTheme, copyText, toast, reducedMotion } from './shared.js';

initTheme(document.getElementById('theme-toggle'));

/* ---------- Scroll progress (transform only, one rAF per frame) ---------- */
const bar = document.getElementById('progress-bar');
let ticking = false;
function updateProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? Math.min(1, scrollY / max) : 0;
  bar.style.transform = `scaleX(${p})`;
  ticking = false;
}
addEventListener(
  'scroll',
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateProgress);
    }
  },
  { passive: true },
);
addEventListener('resize', updateProgress, { passive: true });
updateProgress();

/* ---------- Live Kathmandu clock ---------- */
const clock = document.getElementById('clock');
const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kathmandu',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
function tick() {
  clock.textContent = `${fmt.format(new Date())} IN KATHMANDU`;
}
tick();
setTimeout(() => {
  tick();
  setInterval(tick, 60_000);
}, (60 - new Date().getSeconds()) * 1000);

/* ---------- Reveals ---------- */
const revealIO = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        revealIO.unobserve(e.target);
      }
    }
  },
  { rootMargin: '0px 0px -10% 0px', threshold: 0.08 },
);
document.querySelectorAll('.reveal').forEach((el) => revealIO.observe(el));

/* ---------- Index: active section with a sliding dash ---------- */
const nav = document.querySelector('.index');
const dash = nav.querySelector('.index-dash');
const links = new Map([...nav.querySelectorAll('[data-nav]')].map((a) => [a.dataset.nav, a]));
let current = null;
function setActive(id) {
  if (id === current || !links.has(id)) return;
  current = id;
  links.forEach((a, key) => a.classList.toggle('active', key === id));
  const a = links.get(id);
  dash.style.setProperty('--dash-y', `${a.offsetTop + a.offsetHeight / 2 - 0.75}px`);
  nav.classList.add('ready');
}
const visible = new Map();
const sectionIO = new IntersectionObserver(
  (entries) => {
    for (const e of entries) visible.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
    // The topmost section that is in the reading band wins.
    for (const s of sections) {
      if (visible.get(s.id) > 0) {
        setActive(s.id);
        break;
      }
    }
  },
  { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.01] },
);
const sections = [...document.querySelectorAll('[data-section]')];
sections.forEach((s) => sectionIO.observe(s));
setActive('home');

/* ---------- Copy email ---------- */
const chip = document.getElementById('copy-email');
chip.addEventListener('click', async () => {
  const ok = await copyText(chip.dataset.email);
  toast(ok ? 'Email copied to clipboard' : chip.dataset.email);
  if (ok) {
    chip.classList.add('copied');
    setTimeout(() => chip.classList.remove('copied'), 1800);
  }
});

/* ---------- GitHub contributions (live, last 26 weeks) ---------- */
const WEEKS = 26;
const grid = document.getElementById('gh-grid');
function renderGrid(levels) {
  const frag = document.createDocumentFragment();
  levels.forEach((lvl, i) => {
    const cell = document.createElement('i');
    if (lvl) cell.dataset.l = lvl;
    cell.style.setProperty('--d', `${Math.floor(i / 7) * 28}ms`);
    frag.appendChild(cell);
  });
  grid.replaceChildren(frag);
}
renderGrid(new Array(WEEKS * 7).fill(0));

let ghLoaded = false;
async function loadContributions() {
  if (ghLoaded) return;
  ghLoaded = true;
  try {
    const res = await fetch('https://github-contributions-api.jogruber.de/v4/singhchetan14?y=last');
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const days = data.contributions ?? [];
    // Align to whole weeks that start on Sunday, newest week last.
    const last = days.slice(-(WEEKS * 7 + 6));
    const start = last.findIndex((d) => new Date(`${d.date}T00:00:00Z`).getUTCDay() === 0);
    const span = last.slice(start, start + WEEKS * 7);
    const levels = span.map((d) => d.level ?? 0);
    while (levels.length < WEEKS * 7) levels.push(0);
    renderGrid(levels);
    const total = span.reduce((n, d) => n + (d.count ?? 0), 0);
    document.getElementById('gh-sub').textContent = `${total} contributions, synced live`;
  } catch {
    document.getElementById('gh-sub').textContent = 'contributions on GitHub';
  }
  requestAnimationFrame(() => requestAnimationFrame(() => grid.classList.add('in')));
}
new IntersectionObserver(
  (entries, io) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      loadContributions();
    }
  },
  { rootMargin: '400px 0px' },
).observe(grid);

/* ---------- Packet Run: loaded only when the visitor presses Play ---------- */
const playBtn = document.getElementById('play-btn');
const poster = document.getElementById('game-poster');
playBtn.addEventListener('click', async () => {
  if (playBtn.disabled) return;
  playBtn.disabled = true;
  playBtn.classList.add('loading');
  try {
    const { mountPacketRun } = await import('./game/packet-run.js');
    mountPacketRun(document.getElementById('game'), { reducedMotion: reducedMotion() });
    poster.classList.add('hide');
    setTimeout(() => poster.remove(), 450);
  } catch (err) {
    console.error(err);
    playBtn.disabled = false;
    playBtn.classList.remove('loading');
    toast('Could not load the game. Try again.');
  }
});
// Warm the chunk when the visitor gets close, so Play feels instant.
new IntersectionObserver(
  (entries, io) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
      idle(() => import('./game/packet-run.js').catch(() => {}));
    }
  },
  { rootMargin: '300px 0px' },
).observe(document.getElementById('game'));

/* ---------- Social preview cards ---------- */
import('./hovercard.js').then(({ initHoverCards }) => initHoverCards());

/* ---------- Back to top button ---------- */
const toTop = document.getElementById('to-top');
let toTopShown = false;
addEventListener(
  'scroll',
  () => {
    const show = scrollY > innerHeight * 0.9;
    if (show !== toTopShown) {
      toTopShown = show;
      toTop.classList.toggle('show', show);
    }
  },
  { passive: true },
);

/* ---------- Desktop-only pointer effects: aura, spotlight, magnetic buttons ---------- */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reducedMotion()) {
  const aura = document.getElementById('aura');
  let ax = innerWidth / 2;
  let ay = innerHeight / 3;
  let tx = ax;
  let ty = ay;
  let auraRaf = 0;
  const follow = () => {
    ax += (tx - ax) * 0.12;
    ay += (ty - ay) * 0.12;
    aura.style.transform = `translate3d(${ax}px, ${ay}px, 0)`;
    auraRaf = Math.abs(tx - ax) + Math.abs(ty - ay) > 0.5 ? requestAnimationFrame(follow) : 0;
  };
  addEventListener(
    'pointermove',
    (e) => {
      tx = e.clientX;
      ty = e.clientY;
      aura.classList.add('on');
      if (!auraRaf) auraRaf = requestAnimationFrame(follow);
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => aura.classList.remove('on'));

  document.querySelectorAll('.hero, .contact, .list').forEach((el) => {
    el.addEventListener(
      'pointermove',
      (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      },
      { passive: true },
    );
  });

  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.18;
      const y = (e.clientY - r.top - r.height / 2) * 0.3;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });
}
