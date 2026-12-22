import { mulberry32, hashSeed } from './random.js';
import { buildTrack, variantFromSeed, SURFACES } from './track-layouts.js';
import { createKart, stepKart, kartSpeed } from './kart-physics.js';
import { aiInput } from './rival-ai.js';
import { ITEM_DEFS, grantItem, useItem, updateItems } from './items-comeback.js';
import { drawWorld, spawnParticles } from './render-world.js';
import { drawHud, drawTitle, drawCountdown, drawResults } from './race-hud.js';
import { SailAudio } from './audio-sails.js';
import { Input } from './input.js';
import { applyShot } from './shots.js';

const W = 1280;
const H = 720;
const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const KART_DEFS = [
  { name: "Mina Marlin", color: "#00b8a9", accent: "#ffffff", isPlayer: false, skill: 0.91, lane: -0.3, aiSeed: 11111 },
  { name: "Old Bram", color: "#f5b301", accent: "#7a4a00", isPlayer: false, skill: 0.89, lane: 0.3, aiSeed: 22222 },
  { name: "Pippa Puffin", color: "#8b5cf6", accent: "#ffffff", isPlayer: false, skill: 0.93, lane: -0.7, aiSeed: 33333 },
  { name: "Captain Kelp", color: "#22c55e", accent: "#064e2b", isPlayer: false, skill: 0.88, lane: 0.7, aiSeed: 44444 },
  { name: "You \u00b7 Captain Coral", color: "#ff4632", accent: "#ffffff", isPlayer: true, skill: 1.0, lane: 0.0, aiSeed: 12345 },
  { name: "Rosa Reef", color: "#ec4899", accent: "#ffffff", isPlayer: false, skill: 0.95, lane: -0.5, aiSeed: 55555 },
  { name: "Finn Fathom", color: "#38bdf8", accent: "#083344", isPlayer: false, skill: 0.88, lane: 0.5, aiSeed: 66666 },
  { name: "Gulliver Gale", color: "#fb923c", accent: "#ffffff", isPlayer: false, skill: 0.87, lane: -0.1, aiSeed: 77777 },
];

const FIXED_DT = 1 / 120;
let race = null;
let audio = null;
let input = null;
let lastTime = 0;
let accumulator = 0;
let shotMode = false;
let shotTimer = 0;

/* ------------------------------------------------------------------ */
/*  Race creation                                                      */
/* ------------------------------------------------------------------ */
function newRace(seed) {
  const v = variantFromSeed(seed);
  const track = buildTrack(v.layout, v.anchor, v.item, v.surface);
  track.surface = SURFACES[v.surface];
  const rng = mulberry32(seed);
  const karts = [];

  for (let i = 0; i < 8; i++) {
    const def = KART_DEFS[i];
    const row = Math.floor(i / 2);
    const col = i % 2;
    const sampleFloat = -18 - row * 17;
    const lat = col === 0 ? 38 : -38;
    const rawIdx = ((Math.floor(sampleFloat) % track.samples.length) + track.samples.length) % track.samples.length;
    const s = track.samples[rawIdx];
    const px = s.x + s.nx * lat;
    const py = s.y + s.ny * lat;
    const k = createKart(def, px, py, Math.atan2(s.ty, s.tx));
    k.sampleIdx = rawIdx;
    k.totalProgress = sampleFloat;
    k.lap = 1;
    k.position = i + 1;
    k.finished = false;
    k.finishTime = 0;
    k.rng = mulberry32(seed + i);
    karts.push(k);
  }

  const player = karts[4];
  race = {
    track,
    surface: track.surface,
    karts,
    player,
    state: 'title',
    time: 0,
    countdownT: 3.0,
    variant: { ...v, seed },
    particles: [],
    events: [],
    message: '',
    messageT: 0,
    shot: null,
    camera: { x: player.x, y: player.y, viewH: 640, kick: 0 },
    rng,
    paused: false,
    results: []
  };
  if (!audio) audio = new SailAudio();
  if (!input) input = new Input(canvas);
  window.__race = race;
  statusEl.textContent = 'LAP 1/3 POS 5/8';
}

function startRace() {
  if (!race) return;
  race.state = 'countdown';
  race.countdownT = 3.0;
  race.time = 0;
  audio.ensure();
}

/* ------------------------------------------------------------------ */
/*  Event dispatch helpers                                             */
/* ------------------------------------------------------------------ */
function dispatchEvent(e) {
  if (audio) {
    switch (e.type) {
      case 'release': case 'driftboost': case 'boost': audio.play('boost'); break;
      case 'pickup': audio.play('pickup'); break;
      case 'ink': case 'spin': audio.play('ink'); break;
      case 'tether': audio.play('tether'); break;
      case 'shield': audio.play('shield'); break;
      case 'splash': if (e.kart === race.player) audio.play('splash'); break;
      case 'lap': if (e.kart === race.player) audio.play('lap'); break;
      case 'finish': if (e.kart === race.player) audio.play('finish'); break;
      case 'go': audio.play('go'); break;
    }
  }
  if (e.kart !== race.player) return;
  if (e.type === 'release' && (e.swept || 0) > 0.65) {
    race.message = 'SLINGSHOT!'; race.messageT = 1.1; race.camera.kick = 1;
  }
  if (e.type === 'tether' && e.shortcut) {
    race.message = 'SHORTCUT!'; race.messageT = 1.2;
  }
  if (e.type === 'pickup' && e.item) {
    race.message = (ITEM_DEFS[e.item]?.name || 'ITEM').toUpperCase();
    race.messageT = 1.0;
  }
}

/* ------------------------------------------------------------------ */
/*  One physics / logic sub-step                                       */
/* ------------------------------------------------------------------ */
function step(dt) {
  if (race.paused || shotMode) return;

  /* -- countdown ---------------------------------------------------- */
  if (race.state === 'countdown') {
    race.countdownT -= dt;
    if (race.countdownT <= 0 && race.countdownT + dt > 0) {
      race.state = 'race';
      race.message = 'GO!';
      race.messageT = 1.0;
      race.events.push({ type: 'go', x: race.player.x, y: race.player.y });
    }
    if (race.countdownT > 0) return;
  }
  if (race.state !== 'race') return;

  race.time += dt;
  const player = race.player;
  const pInput = window.__autopilot
    ? aiInput(player, race, dt)
    : input.read();

  /* -- player item use (autopilot) ---------------------------------- */
  if (window.__autopilot && player.wantItem && player.item) {
    useItem(player, race, race.events);
    player.wantItem = false;
  }

  /* -- player item use (manual) ------------------------------------- */
  if (pInput.item && player.item) {
    const usedName = ITEM_DEFS[player.item]?.name || 'ITEM';
    useItem(player, race, race.events);
    race.message = usedName.toUpperCase() + '!';
    race.messageT = 1.2;
  }
  if (player.wantItem) {
    useItem(player, race, race.events);
    player.wantItem = false;
  }

  /* -- AI & physics ----------------------------------------------- */
  for (const k of race.karts) {
    let inp = pInput;
    if (!k.isPlayer) {
      inp = aiInput(k, race, dt);
      if (k.wantItem && k.item) {
        useItem(k, race, race.events);
        k.wantItem = false;
      }
    }
    stepKart(k, inp, race.track, dt, race.events);
  }

  /* -- kart-kart collisions --------------------------------------- */
  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      const a = race.karts[i];
      const b = race.karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 46 && dist > 0) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = 46 - dist;
        a.x -= nx * overlap * 0.5;
        a.y -= ny * overlap * 0.5;
        b.x += nx * overlap * 0.5;
        b.y += ny * overlap * 0.5;
        const relVx = a.vx - b.vx;
        const relVy = a.vy - b.vy;
        const relDot = relVx * nx + relVy * ny;
        if (relDot < 0) {
          a.vx -= nx * relDot * 0.5;
          a.vy -= ny * relDot * 0.5;
          b.vx += nx * relDot * 0.5;
          b.vy += ny * relDot * 0.5;
        }
      }
    }
  }

  /* -- item updates ----------------------------------------------- */
  updateItems(race, dt, race.events);

  /* -- lap / finish tracking -------------------------------------- */
  let maxProg = -Infinity;
  for (const k of race.karts) {
    const lapProg = k.totalProgress;
    const N = race.track.samples.length;
    const lap = Math.min(3, Math.max(1, Math.floor(lapProg / N) + 1));
    if (lap > k.lap) {
      k.lap = lap;
      race.events.push({ type: 'lap', kart: k, x: k.x, y: k.y });
      if (k.isPlayer) {
        race.message = lap === 3 ? 'FINAL LAP!' : `LAP ${lap}`;
        race.messageT = 2.0;
      }
    }
    if (lapProg >= 3 * N && !k.finished) {
      k.finished = true;
      k.finishTime = race.time;
      race.events.push({ type: 'finish', kart: k, x: k.x, y: k.y });
    }
    if (lapProg > maxProg) maxProg = lapProg;
  }

  /* -- finish check ----------------------------------------------- */
  if (race.player.finished && race.state === 'race') {
    race.state = 'finished';
    race.results = [...race.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
    race.player.position = race.results.indexOf(race.player) + 1;
  } else {
    const sorted = [...race.karts].sort((a, b) => b.totalProgress - a.totalProgress);
    sorted.forEach((k, i) => { k.position = i + 1; });
  }

  /* -- message decay ---------------------------------------------- */
  if (race.messageT > 0) race.messageT -= dt;

  /* -- camera follow ---------------------------------------------- */
  const cam = race.camera;
  const lookX = player.vx * 0.35;
  const lookY = player.vy * 0.35;
  const targetH = player.boostT > 0 ? 700 : 640;
  cam.x += (player.x + lookX - cam.x) * (1 - Math.exp(-4 * dt));
  cam.y += (player.y + lookY - cam.y) * (1 - Math.exp(-4 * dt));
  cam.viewH += (targetH - cam.viewH) * (1 - Math.exp(-4 * dt));
  if (cam.kick > 0) cam.kick *= 0.9;

  /* -- spawn particles & dispatch --------------------------------- */
  spawnParticles(race, race.events);
  for (const e of race.events) {
    dispatchEvent(e);
  }
  race.events = [];

  /* -- particle lifecycle ----------------------------------------- */
  for (let i = race.particles.length - 1; i >= 0; i--) {
    const pt = race.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) { race.particles.splice(i, 1); continue; }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= (1 - 1.6 * dt);
    pt.vy *= (1 - 1.6 * dt);
    if (pt.type === 'confetti') {
      pt.vy += 260 * dt;
      pt.rot = (pt.rot || 0) + dt * 7;
    }
    if (pt.type === 'smoke') {
      pt.size += 26 * dt;
      pt.vy -= 30 * dt;
    }
  }

  /* -- engine audio ----------------------------------------------- */
  if (audio) audio.engine(Math.min(1, kartSpeed(player) / 500), player.drifting);
}

/* ------------------------------------------------------------------ */
/*  Rendering                                                          */
/* ------------------------------------------------------------------ */
function render(time) {
  if (!race) return;
  const t = time / 1000;

  ctx.fillStyle = '#003333';
  ctx.fillRect(0, 0, W, H);

  if (shotMode) {
    drawWorld(ctx, race, W, H, t);
    if (race.state === 'countdown') {
      drawHud(ctx, race, W, H);
      drawCountdown(ctx, race, W, H);
    } else if (race.state === 'finished') {
      drawResults(ctx, race, W, H);
    } else {
      drawHud(ctx, race, W, H);
    }
    return;
  }

  if (race.state === 'title' && !shotMode) {
    const b = race.track.bounds;
    race.camera.x = (b.minX + b.maxX) / 2 + Math.cos(t * 0.05) * 120;
    race.camera.y = (b.minY + b.maxY) / 2 + Math.sin(t * 0.05) * 80;
    race.camera.viewH = Math.max(b.maxY - b.minY, (b.maxX - b.minX) * 9 / 16) * 1.04;
  }

  drawWorld(ctx, race, W, H, t);

  if (race.state === 'title') {
    drawTitle(ctx, race, W, H, t);
  } else if (race.state === 'countdown') {
    drawHud(ctx, race, W, H);
    drawCountdown(ctx, race, W, H);
  } else if (race.state === 'race') {
    drawHud(ctx, race, W, H);
  } else if (race.state === 'finished') {
    drawResults(ctx, race, W, H);
  }

  if (statusEl) {
    const p = race.player;
    statusEl.textContent = `LAP ${Math.min(p.lap, 3)}/3 POS ${p.position}/8`;
  }
}

/* ------------------------------------------------------------------ */
/*  Game loop                                                          */
/* ------------------------------------------------------------------ */
function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  let dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (dt > 0.1) dt = 0.1;

  /* Keyboard overrides */
  if (!shotMode && input) {
    if (input.pressed('KeyP')) race.paused = !race.paused;
    if (input.pressed('KeyM')) audio?.toggleMute?.();
    if (race.state === 'title') {
      if (input.pressed('Enter')) { audio?.ensure(); startRace(); }
      else if (input.pressed('KeyR')) newRace((race.variant.seed + 1) >>> 0);
    } else if (race.state === 'finished') {
      if (input.pressed('Enter')) { const sd = race.variant.seed; newRace(sd); startRace(); }
      else if (input.pressed('KeyR')) { newRace((race.variant.seed + 1) >>> 0); startRace(); }
    }
  }

  /* Fixed-step accumulator */
  if (!race.paused && !shotMode) {
    accumulator += dt;
    while (accumulator >= FIXED_DT) {
      step(FIXED_DT);
      accumulator -= FIXED_DT;
    }
  }

  render(timestamp);
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------------ */
/*  Initialization                                                     */
/* ------------------------------------------------------------------ */
const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') ? parseInt(params.get('seed')) : Math.floor(Math.random() * 100000);
const shotName = params.get('shot');

newRace(seed);
shotMode = !!shotName;

if (shotMode) {
  applyShot(race, shotName);
  race.paused = true;
} else {
  window.addEventListener('keydown', () => audio?.ensure(), { once: true });
  window.addEventListener('pointerdown', () => audio?.ensure(), { once: true });
}

window.__race = race;
window.__ready = true;
window.__startRace = () => startRace();
window.__step = (sec) => { for (let i = 0; i < sec * 120; i++) step(1 / 120); };
window.__newRace = (s) => { newRace(s); };

requestAnimationFrame(loop);

/* ------------------------------------------------------------------ */
/*  Responsive canvas                                                  */
/* ------------------------------------------------------------------ */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * scale) + 'px';
  canvas.style.height = Math.floor(H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
