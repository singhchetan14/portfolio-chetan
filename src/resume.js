import './styles/base.css';
import './styles/resume.css';
import { copyText, toast, reducedMotion } from './shared.js';

const root = document.documentElement;
const reduce = reducedMotion();

/* ---------- 1.2s boot sequence (once per session) ---------- */
const boot = document.getElementById('boot');
const barEl = document.getElementById('boot-bar');
const pctEl = document.getElementById('boot-pct');
const lines = boot.querySelectorAll('.boot-line');
const BOOT_MS = 1200;
let seen = false;
try {
  seen = sessionStorage.getItem('resume-booted') === '1';
  sessionStorage.setItem('resume-booted', '1');
} catch {}

function finishBoot() {
  boot.classList.add('done');
  setTimeout(() => boot.remove(), 500);
  root.classList.add('booted');
  typePrompt();
}

if (seen || reduce) {
  boot.remove();
  root.classList.add('booted');
  typePrompt(true);
} else {
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / BOOT_MS);
    const eased = 1 - Math.pow(1 - p, 2);
    const filled = Math.round(eased * 18);
    barEl.textContent = `[${'█'.repeat(filled)}${'░'.repeat(18 - filled)}]`;
    pctEl.textContent = `${Math.round(eased * 100)}%`;
    if (p > 0.05) lines[0].classList.add('on');
    if (p > 0.4) lines[1].classList.add('on');
    if (p < 1) requestAnimationFrame(step);
    else setTimeout(finishBoot, 120);
  };
  requestAnimationFrame(step);
}

/* ---------- Typed shell prompt ---------- */
function typePrompt(instant = false) {
  const el = document.getElementById('prompt-text');
  const text = 'chetan@herald:~/resume$ open chetan-singh.pdf';
  if (instant) {
    el.textContent = text;
    return;
  }
  let i = 0;
  const tick = () => {
    el.textContent = text.slice(0, ++i);
    if (i < text.length) setTimeout(tick, 18 + Math.random() * 30);
  };
  setTimeout(tick, 250);
}

/* ---------- Fit paper to viewer + zoom ---------- */
const stage = document.getElementById('stage');
const paper = document.getElementById('paper');
const fitBox = document.getElementById('paper-fit');
const zoomLabel = document.getElementById('zoom-label');
const zIn = document.getElementById('zoom-in');
const zOut = document.getElementById('zoom-out');
const ZOOMS = [0.75, 0.9, 1, 1.15, 1.3, 1.5];
let zi = 2;

function fit() {
  const cs = getComputedStyle(stage);
  const avail = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const f = Math.min(1, avail / 760);
  stage.style.setProperty('--fit', f.toFixed(4));
  fitBox.style.height = `${paper.offsetHeight * f * ZOOMS[zi]}px`;
}
function setZoom(next) {
  zi = Math.max(0, Math.min(ZOOMS.length - 1, next));
  stage.style.setProperty('--zoom', ZOOMS[zi]);
  zoomLabel.textContent = `${Math.round(ZOOMS[zi] * 100)}%`;
  zIn.disabled = zi === ZOOMS.length - 1;
  zOut.disabled = zi === 0;
  fit();
}
zIn.addEventListener('click', () => setZoom(zi + 1));
zOut.addEventListener('click', () => setZoom(zi - 1));
new ResizeObserver(fit).observe(stage);
setZoom(zi);

/* ---------- Actions ---------- */
document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => print()));

document.getElementById('copy-link').addEventListener('click', async () => {
  const ok = await copyText(location.href.split('#')[0]);
  toast(ok ? 'Link copied' : location.href);
});

const emailBtn = document.getElementById('copy-email');
const emailLabel = document.getElementById('email-label');
emailBtn.addEventListener('click', async () => {
  const ok = await copyText(emailBtn.dataset.email);
  toast(ok ? 'Email copied to clipboard' : emailBtn.dataset.email);
  if (ok) {
    emailLabel.textContent = 'copied ✓';
    setTimeout(() => (emailLabel.textContent = 'copy address'), 1800);
  }
});
