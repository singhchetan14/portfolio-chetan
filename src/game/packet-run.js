/*
 * Packet Run: an original one-tap endless runner.
 * You are a data packet on its way to the gateway. Jump the firewalls and
 * malware; the line speeds up every 100 hops.
 *
 * Canvas 2D only, no dependencies. Every sprite that needs blur or detail is
 * pre-rendered once, so each frame is a handful of drawImage and fillRect calls.
 */

const H = 416; // logical height; width follows the container's aspect ratio
const GROUND = 298;
const PLAYER = 21;
const GRAVITY = 2600;
const JUMP_V = 830;
const JUMP_CUT = 0.45; // releasing early shortens the jump
const BASE_SPEED = 330; // px per second at ×1
const HOP_PX = 30; // one "hop" per 30px travelled
const LEVEL_EVERY = 100;
const LEVEL_STEP = 0.06;
const MAX_MULT = 2.2;
const COYOTE = 0.08;
const BUFFER = 0.12;

const C = {
  bg: '#161616',
  ink: '#f2f2f0',
  green: '#1f9d55',
  greenDark: '#0b2e1b',
};
const SANS = "'Geist Variable', system-ui, sans-serif";
const MONO = "'Geist Mono Variable', ui-monospace, monospace";

const BEST_KEY = 'packet-run-best';

function makeCanvas(w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * dpr);
  c.height = Math.ceil(h * dpr);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  return [c, g];
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
}

// Tiny seeded PRNG so the background topology is the same on every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mountPacketRun(host, { reducedMotion = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Packet Run game. Press space or tap to jump.');
  canvas.tabIndex = 0;
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: false });

  let W = 832;
  let scale = 1;
  let dpr = 1;
  const sprites = {};
  let bgTile = null;
  let bgTileW = 0;

  let best = 0;
  try {
    best = Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {}

  const s = {
    state: 'ready', // ready | running | paused | over
    t: 0,
    dist: 0,
    hops: 0,
    level: 0,
    mult: 1,
    py: GROUND - PLAYER,
    vy: 0,
    rot: 0,
    grounded: true,
    sinceGround: 0,
    buffered: -1,
    holding: false,
    obstacles: [],
    nextGap: 420,
    trail: [],
    trailT: 0,
    particles: [],
    shake: 0,
    flash: 0,
    newBest: false,
  };

  /* ---------- Sprites ---------- */
  function buildSprites() {
    // Player with its glow baked in.
    const pad = 16;
    const [pc, pg] = makeCanvas(PLAYER + pad * 2, PLAYER + pad * 2, dpr);
    pg.shadowColor = 'rgba(31, 158, 84, 0.6)';
    pg.shadowBlur = 14;
    pg.fillStyle = C.green;
    roundRect(pg, pad, pad, PLAYER, PLAYER, 5);
    pg.fill();
    pg.shadowBlur = 0;
    pg.fillStyle = C.greenDark;
    pg.font = `500 8px ${MONO}`;
    pg.textAlign = 'center';
    pg.textBaseline = 'middle';
    pg.fillText('0x', pad + PLAYER / 2, pad + PLAYER / 2 + 0.5);
    sprites.player = { img: pc, pad };

    // Firewalls (brick walls) in two heights.
    sprites.fw = {};
    for (const h of [44, 62]) {
      const w = 30;
      const [c, g] = makeCanvas(w, h, dpr);
      g.fillStyle = 'rgba(242, 242, 240, 0.92)';
      roundRect(g, 0, 0, w, h, 3);
      g.fill();
      g.fillStyle = 'rgba(22, 22, 22, 0.85)';
      for (let row = 0, y = 9; y < h; row++, y += 9.7) {
        g.fillRect(0, y, w, 1);
      }
      for (let row = 0; row * 9.7 < h; row++) {
        const y = row * 9.7;
        const xs = row % 2 === 0 ? [15] : [7.5, 22.5];
        for (const x of xs) g.fillRect(x, y, 1, Math.min(9, h - y));
      }
      sprites.fw[h] = c;
    }

    // Malware boxes in two sizes.
    sprites.mw = {};
    for (const size of [28, 32]) {
      const [c, g] = makeCanvas(size, size, dpr);
      g.fillStyle = C.bg;
      g.strokeStyle = 'rgba(242, 242, 240, 0.85)';
      g.lineWidth = 1.4;
      roundRect(g, 0.7, 0.7, size - 1.4, size - 1.4, 3);
      g.fill();
      g.stroke();
      g.strokeStyle = C.ink;
      g.lineWidth = 1.6;
      g.lineCap = 'round';
      const m = size * 0.32;
      g.beginPath();
      g.moveTo(m, m);
      g.lineTo(size - m, size - m);
      g.moveTo(size - m, m);
      g.lineTo(m, size - m);
      g.stroke();
      sprites.mw[size] = c;
    }

    // Background network topology: one wide tile that loops.
    bgTileW = Math.max(W, 832) * 1.5;
    const [bc, bg] = makeCanvas(bgTileW, 260, dpr);
    const r = rng(2061);
    const cols = Math.round(bgTileW / 118);
    const nodes = [];
    for (let i = 0; i < cols; i++) {
      const x = (i + 0.5) * (bgTileW / cols);
      nodes.push({ x, y: 70 + r() * 70 });
      nodes.push({ x: x + 30 + r() * 30, y: 165 + r() * 65 });
    }
    bg.strokeStyle = 'rgba(242, 242, 240, 0.09)';
    bg.lineWidth = 1;
    bg.beginPath();
    for (let i = 0; i < nodes.length; i++) {
      for (const j of [i + 1, i + 2, i + 3]) {
        if (j < nodes.length && r() > 0.45) {
          bg.moveTo(nodes[i].x, nodes[i].y);
          bg.lineTo(nodes[j].x, nodes[j].y);
        }
      }
    }
    bg.stroke();
    bg.fillStyle = C.bg;
    bg.strokeStyle = 'rgba(242, 242, 240, 0.28)';
    bg.font = `7px ${MONO}`;
    let ip = 0;
    for (const n of nodes) {
      bg.beginPath();
      bg.arc(n.x, n.y, 2.8, 0, Math.PI * 2);
      bg.fill();
      bg.stroke();
      if (r() > 0.72) {
        bg.fillStyle = 'rgba(242, 242, 240, 0.16)';
        bg.fillText(`10.0.${ip++ * 3}.1`, n.x + 9, n.y - 4);
        bg.fillStyle = C.bg;
      }
    }
    bgTile = bc;
  }

  /* ---------- Sizing ---------- */
  function resize() {
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.round((H * rect.width) / rect.height);
    scale = rect.width / W;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    buildSprites();
    draw();
  }

  /* ---------- Game flow ---------- */
  function reset() {
    Object.assign(s, {
      t: 0,
      dist: 0,
      hops: 0,
      level: 0,
      mult: 1,
      py: GROUND - PLAYER,
      vy: 0,
      rot: 0,
      grounded: true,
      sinceGround: 0,
      buffered: -1,
      obstacles: [],
      nextGap: W * 0.55,
      trail: [],
      particles: [],
      shake: 0,
      flash: 0,
      newBest: false,
    });
  }

  function start() {
    reset();
    s.state = 'running';
    jump();
    wake();
  }

  function jump() {
    if (s.grounded || s.sinceGround < COYOTE) {
      s.vy = -JUMP_V;
      s.grounded = false;
      s.sinceGround = COYOTE;
      s.buffered = -1;
    } else {
      s.buffered = BUFFER;
    }
  }

  function press() {
    s.holding = true;
    if (s.state === 'ready' || s.state === 'over') {
      if (s.state === 'over' && s.t < 0.45) return; // avoid instant accidental retry
      start();
    } else if (s.state === 'paused') {
      resume();
    } else {
      jump();
    }
  }

  function release() {
    s.holding = false;
    if (s.state === 'running' && s.vy < -JUMP_V * 0.35) s.vy *= JUMP_CUT;
  }

  function pause() {
    if (s.state !== 'running') return;
    s.state = 'paused';
    draw();
  }

  function resume() {
    if (s.state !== 'paused') return;
    s.state = 'running';
    wake();
  }

  function die() {
    s.state = 'over';
    s.t = 0;
    const hops = Math.floor(s.hops);
    if (hops > best) {
      best = hops;
      s.newBest = true;
      try {
        localStorage.setItem(BEST_KEY, String(best));
      } catch {}
    }
    if (!reducedMotion) {
      s.shake = 0.25;
      const cx = playerX() + PLAYER / 2;
      const cy = s.py + PLAYER / 2;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const v = 120 + Math.random() * 180;
        s.particles.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0.7 });
      }
    }
    if (navigator.vibrate) navigator.vibrate(30);
  }

  const playerX = () => Math.round(Math.min(W * 0.275, 229));

  function spawn() {
    const kind = Math.random() < 0.55 ? 'fw' : 'mw';
    if (kind === 'fw') {
      const h = Math.random() < 0.6 ? 44 : 62;
      s.obstacles.push({ kind, x: W + 20, w: 30, h });
    } else {
      const size = Math.random() < 0.5 ? 28 : 32;
      s.obstacles.push({ kind, x: W + 20, w: size, h: size });
    }
    // Gap scales with speed so every gap stays clearable.
    const speed = BASE_SPEED * s.mult;
    const air = (2 * JUMP_V) / GRAVITY; // seconds in the air
    const minGap = speed * air + 70;
    s.nextGap = minGap + Math.random() * speed * 0.9;
  }

  /* ---------- Update ---------- */
  function update(dt) {
    s.t += dt;
    if (s.flash > 0) s.flash -= dt;
    if (s.shake > 0) s.shake -= dt;

    for (const p of s.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += GRAVITY * 0.5 * dt;
      p.life -= dt;
    }
    s.particles = s.particles.filter((p) => p.life > 0);

    if (s.state !== 'running') return;

    const speed = BASE_SPEED * s.mult;
    const dx = speed * dt;
    s.dist += dx;
    s.hops += dx / HOP_PX;

    const level = Math.floor(s.hops / LEVEL_EVERY);
    if (level !== s.level) {
      s.level = level;
      s.mult = Math.min(MAX_MULT, 1 + level * LEVEL_STEP);
      s.flash = 1.2;
    }

    // Player physics
    s.vy += GRAVITY * dt;
    s.py += s.vy * dt;
    if (s.py >= GROUND - PLAYER) {
      s.py = GROUND - PLAYER;
      s.vy = 0;
      if (!s.grounded) {
        s.grounded = true;
        s.rot = 0;
      }
      s.sinceGround = 0;
      if (s.buffered > 0) jump();
    } else {
      s.grounded = false;
      s.sinceGround += dt;
      s.rot += dt * Math.PI * 1.6;
    }
    if (s.buffered > 0) s.buffered -= dt;

    // Trail
    s.trailT += dt;
    if (s.trailT > 0.035) {
      s.trailT = 0;
      if (!s.grounded) s.trail.push({ x: playerX(), y: s.py, life: 0.3 });
    }
    for (const tr of s.trail) {
      tr.x -= dx;
      tr.life -= dt;
    }
    s.trail = s.trail.filter((tr) => tr.life > 0);

    // Obstacles
    s.nextGap -= dx;
    if (s.nextGap <= 0) spawn();
    for (const o of s.obstacles) o.x -= dx;
    s.obstacles = s.obstacles.filter((o) => o.x + o.w > -40);

    // Collision with a small forgiveness margin
    const px = playerX() + 3;
    const py = s.py + 3;
    const ps = PLAYER - 6;
    for (const o of s.obstacles) {
      const oy = GROUND - o.h;
      if (px < o.x + o.w - 2 && px + ps > o.x + 2 && py + ps > oy + 2) {
        die();
        break;
      }
    }
  }

  /* ---------- Draw ---------- */
  function text(str, x, y, font, color, align = 'left', spacing = 0) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
    ctx.fillText(str, x, y);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }

  function draw() {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);

    if (s.shake > 0) {
      const k = s.shake * 18;
      ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k);
    }

    // Parallax topology
    if (bgTile) {
      const off = (s.dist * 0.15) % bgTileW;
      ctx.drawImage(bgTile, -off, 30, bgTileW, 260);
      ctx.drawImage(bgTile, bgTileW - off, 30, bgTileW, 260);
    }

    // Speed streaks
    const streakOff = (s.dist * 1.6) % (W + 120);
    ctx.fillStyle = 'rgba(242, 242, 240, 0.07)';
    ctx.fillRect(28 - ((streakOff * 0.3) % 40), 277, 83, 1);
    ctx.fillStyle = 'rgba(242, 242, 240, 0.05)';
    ctx.fillRect(62 - ((streakOff * 0.5) % 50), 262, 55, 1);
    ctx.fillRect(14 - ((streakOff * 0.4) % 30), 250, 42, 1);

    // Network line with nodes
    ctx.fillStyle = 'rgba(242, 242, 240, 0.55)';
    ctx.fillRect(0, GROUND, W, 1.4);
    const step = 111;
    const nodeOff = s.dist % step;
    ctx.fillStyle = C.bg;
    ctx.strokeStyle = 'rgba(242, 242, 240, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = 28 - nodeOff; x < W + step; x += step) {
      ctx.moveTo(x + 3.5, GROUND + 0.7);
      ctx.arc(x, GROUND + 0.7, 3.5, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
    text('eth0  →  gateway', 19, GROUND + 20, `7.6px ${MONO}`, 'rgba(242, 242, 240, 0.3)', 'left', 0.45);

    // Obstacles and labels
    for (const o of s.obstacles) {
      const y = GROUND - o.h;
      if (o.kind === 'fw') ctx.drawImage(sprites.fw[o.h], o.x, y, o.w, o.h);
      else ctx.drawImage(sprites.mw[o.w], o.x, y, o.w, o.h);
      text(o.kind === 'fw' ? 'FW' : 'MALWARE', o.x + o.w / 2, GROUND + 20, `6.9px ${MONO}`, 'rgba(242, 242, 240, 0.5)', 'center');
    }

    // Trail
    for (const tr of s.trail) {
      const a = Math.max(0, tr.life / 0.3);
      ctx.fillStyle = `rgba(31, 157, 85, ${0.32 * a})`;
      roundRect(ctx, tr.x + 3, tr.y + 3, 15, 15, 4);
      ctx.fill();
    }

    // Player
    if (s.state !== 'over' || reducedMotion) {
      const { img, pad } = sprites.player;
      const x = playerX();
      const bob = s.state === 'ready' && !reducedMotion ? Math.sin(s.t * 4) * 2 : 0;
      ctx.save();
      ctx.translate(x + PLAYER / 2, s.py + PLAYER / 2 + bob);
      if (!s.grounded && !reducedMotion) ctx.rotate(Math.min(s.rot, Math.PI));
      ctx.drawImage(img, -PLAYER / 2 - pad, -PLAYER / 2 - pad, PLAYER + pad * 2, PLAYER + pad * 2);
      ctx.restore();
    }

    for (const p of s.particles) {
      ctx.fillStyle = `rgba(31, 157, 85, ${Math.max(0, p.life / 0.7)})`;
      ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
    }

    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    drawHud();
  }

  function drawHud() {
    text('PACKET RUN', 19, 28, `8.3px ${MONO}`, 'rgba(242, 242, 240, 0.55)', 'left', 1);

    const hops = Math.floor(s.hops);
    text(hops.toLocaleString('en-US'), W / 2, 30, `500 19.4px ${SANS}`, C.ink, 'center');
    text('HOPS', W / 2, 44, `6.9px ${MONO}`, 'rgba(242, 242, 240, 0.45)', 'center', 0.7);

    // Speed meter, best, pause
    const rx = W - 146;
    text(`SPEED ×${s.mult.toFixed(1)}`, rx, 27, `9px ${MONO}`, 'rgba(242, 242, 240, 0.7)');
    ctx.fillStyle = 'rgba(242, 242, 240, 0.12)';
    roundRect(ctx, rx, 34.7, 76, 2, 1.4);
    ctx.fill();
    const prog = s.mult >= MAX_MULT ? 1 : (s.hops % LEVEL_EVERY) / LEVEL_EVERY;
    ctx.fillStyle = C.green;
    roundRect(ctx, rx, 34.7, Math.max(2, 76 * prog), 2, 1.4);
    ctx.fill();
    text(`BEST ${best.toLocaleString('en-US')}`, rx, 48, `6.9px ${MONO}`, 'rgba(242, 242, 240, 0.35)', 'left', 0.4);

    const bx = W - 42;
    ctx.fillStyle = 'rgba(242, 242, 240, 0.08)';
    ctx.beginPath();
    ctx.arc(bx + 11, 27.7, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(242, 242, 240, 0.8)';
    if (s.state === 'paused') {
      ctx.beginPath();
      ctx.moveTo(bx + 8.5, 22.5);
      ctx.lineTo(bx + 15.5, 27.7);
      ctx.lineTo(bx + 8.5, 32.9);
      ctx.fill();
    } else {
      ctx.fillRect(bx + 7.6, 23.5, 2.1, 8.3);
      ctx.fillRect(bx + 12.5, 23.5, 2.1, 8.3);
    }

    text(
      'TAP / SPACE  to jump      ·      speed rises every 100 hops',
      W / 2,
      H - 22,
      `8.3px ${MONO}`,
      'rgba(242, 242, 240, 0.4)',
      'center',
      0.5,
    );

    if (s.flash > 0 && s.state === 'running') {
      const a = Math.min(1, s.flash / 0.4);
      text(`SPEED ×${s.mult.toFixed(1)}`, W / 2, 120, `500 13px ${MONO}`, `rgba(31, 157, 85, ${a})`, 'center', 2);
    }

    if (s.state === 'ready') {
      overlay('Tap, click or press space to start', 'Hold to jump higher. Release early for a short hop.');
    } else if (s.state === 'paused') {
      overlay('Paused', 'Tap or press space to resume');
    } else if (s.state === 'over') {
      overlay(
        s.newBest ? `Packet dropped · new best ${best.toLocaleString('en-US')}` : 'Packet dropped',
        `${Math.floor(s.hops).toLocaleString('en-US')} hops · tap or press space to retry`,
      );
    }
  }

  function overlay(title, sub) {
    ctx.fillStyle = 'rgba(22, 22, 22, 0.55)';
    roundRect(ctx, W / 2 - 170, 128, 340, 62, 12);
    ctx.fill();
    text(title, W / 2, 155, `500 15px ${SANS}`, C.ink, 'center');
    text(sub, W / 2, 175, `8.5px ${MONO}`, 'rgba(242, 242, 240, 0.55)', 'center', 0.3);
  }

  /* ---------- Loop: runs only while needed ---------- */
  let raf = 0;
  let last = 0;
  let inView = true;
  function frame(now) {
    raf = 0;
    const dt = Math.min(1 / 30, (now - last) / 1000 || 0);
    last = now;
    update(dt);
    draw();
    const animating =
      s.state === 'running' || s.particles.length > 0 || s.shake > 0 || (s.state === 'ready' && !reducedMotion) || (s.state === 'over' && s.t < 0.5);
    if (s.state === 'over') s.t += 0; // t is advanced in update
    if (animating && inView && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (!raf && inView && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  /* ---------- Input ---------- */
  function hitPause(e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / scale;
    const y = (e.clientY - r.top) / scale;
    return x > W - 60 && y < 56;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    if (hitPause(e) && (s.state === 'running' || s.state === 'paused')) {
      s.state === 'running' ? pause() : resume();
      return;
    }
    press();
    wake();
  });
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
  addEventListener('keydown', (e) => {
    if (!inView) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (JUMP_KEYS.has(e.code)) {
      // Only take over space when the game is the thing on screen.
      e.preventDefault();
      if (!e.repeat) {
        press();
        wake();
      }
    } else if ((e.code === 'KeyP' || e.code === 'Escape') && s.state === 'running') {
      pause();
    }
  });
  addEventListener('keyup', (e) => {
    if (JUMP_KEYS.has(e.code)) release();
  });

  // Pause when the game scrolls away or the tab is hidden.
  new IntersectionObserver(
    ([entry]) => {
      inView = entry.intersectionRatio > 0.35;
      if (!inView) pause();
      else wake();
    },
    { threshold: [0, 0.35, 0.6] },
  ).observe(host);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else wake();
  });

  new ResizeObserver(() => resize()).observe(host);
  resize();
  const ready = document.fonts?.ready ?? Promise.resolve();
  ready.then(() => {
    buildSprites();
    draw();
  });
  canvas.focus({ preventScroll: true });
  wake();
}
