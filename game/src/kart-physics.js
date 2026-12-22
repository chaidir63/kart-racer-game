// game/src/kart-physics.js
// Exports: createKart, nearestSample, stepKart, kartSpeed

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;

/* ------------------------------------------------------------------ */
/*  Kart factory                                                       */
/* ------------------------------------------------------------------ */
function createKart(def, x, y, angle) {
  return {
    name: def.name || 'Kart',
    color: def.color || '#ff0000',
    accent: def.accent || '#ffffff',
    isPlayer: !!def.isPlayer,
    skill: def.skill || 0.9,
    lane: def.lane || 0,
    x: x,
    y: y,
    vx: 0,
    vy: 0,
    angle: angle,
    preSpinAngle: angle,
    steerVis: 0,
    sampleIdx: 0,
    totalProgress: 0,
    lap: 0,
    position: 8,
    finished: false,
    finishTime: 0,
    item: null,
    boostT: 0,
    spinT: 0,
    spinDir: 1,
    shieldT: 0,
    magnetT: 0,
    inkSlowT: 0,
    driftCharge: 0,
    drifting: false,
    offTrack: 0,
    tether: null,
    anchorPrev: false,
    wantItem: false,
    aiSeed: def.aiSeed || 0,
    splashCd: 0,
    speed: 0
  };
}

/* ------------------------------------------------------------------ */
/*  Nearest track sample (local search around hint)                    */
/* ------------------------------------------------------------------ */
function nearestSample(track, x, y, hint) {
  const samples = track.samples;
  const len = samples.length;
  let bestIdx = hint;
  let bestDist = Infinity;
  let bestLat = 0;
  const range = 70;
  hint = ((Math.floor(hint) % len) + len) % len;

  for (let i = -range; i <= range; i++) {
    const idx = (hint + i + len) % len;
    const s = samples[idx];
    const dx = x - s.x;
    const dy = y - s.y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      bestIdx = idx;
      bestLat = dx * s.nx + dy * s.ny;
    }
  }
  return { index: bestIdx, dist: Math.sqrt(bestDist), lateral: bestLat };
}

/* ------------------------------------------------------------------ */
/*  Main kart stepping function                                        */
/* ------------------------------------------------------------------ */
function stepKart(kart, input, track, dt, events) {
  /* --- Safety: reset if NaN -------------------------------------- */
  if (!Number.isFinite(kart.x) || !Number.isFinite(kart.y) || !Number.isFinite(kart.angle)) {
    const s0 = track.samples[
      ((Math.floor(kart.sampleIdx) % track.samples.length) + track.samples.length)
      % track.samples.length
    ];
    kart.x = s0.x;
    kart.y = s0.y;
    kart.vx = 0;
    kart.vy = 0;
    kart.angle = Math.atan2(s0.ty, s0.tx);
    kart.tether = null;
  }

  const surf = track.surface;
  const grip = kart.drifting ? 2.4 : surf.grip;

  /* --- Decaying timers ------------------------------------------- */
  if (kart.boostT > 0) kart.boostT -= dt;
  if (kart.shieldT > 0) kart.shieldT -= dt;
  if (kart.magnetT > 0) kart.magnetT -= dt;
  if (kart.inkSlowT > 0) kart.inkSlowT -= dt;

  /* --- Spin state (early return) --------------------------------- */
  if (kart.spinT > 0) {
    kart.spinT -= dt;
    const spinSpeed = TAU / 0.9;
    kart.angle += kart.spinDir * spinSpeed * dt;
    kart.vx *= 0.92;
    kart.vy *= 0.92;
    if (kart.spinT <= 0) {
      kart.angle = kart.preSpinAngle;
      kart.spinT = 0;
    }
    kart.steerVis = 0;
    kart.x += kart.vx * dt;
    kart.y += kart.vy * dt;
    const nsSpin = nearestSample(track, kart.x, kart.y, kart.sampleIdx);
    const nSpin = track.samples.length;
    let dSpin = nsSpin.index - kart.sampleIdx;
    if (dSpin > nSpin / 2) dSpin -= nSpin;
    else if (dSpin < -nSpin / 2) dSpin += nSpin;
    kart.totalProgress += dSpin;
    kart.sampleIdx = nsSpin.index;
    kart.speed = Math.hypot(kart.vx, kart.vy);
    kart.anchorPrev = input.anchor;
    return;
  }

  /* --- Steering -------------------------------------------------- */
  let steer = input.steer;
  const speed = Math.hypot(kart.vx, kart.vy);
  let speedFactor = Math.min(1, Math.max(0, (speed - 10) / 110));
  if (speed < 1) speedFactor = 0;
  if (speed < 10 && input.throttle < -0.1) speedFactor = 0.5;

  let turnRate = 2.5 * speedFactor;
  let currentGrip = grip;

  /* --- Drift logic ----------------------------------------------- */
  const wantDrift = input.drift && Math.abs(steer) > 0.2 && speed > 170;
  if (wantDrift) {
    kart.drifting = true;
    turnRate *= 1.55;
    currentGrip = 2.4;
    kart.driftCharge = Math.min(1, kart.driftCharge + dt / 1.1);
  } else if (kart.drifting) {
    if (kart.driftCharge > 0.35) {
      kart.boostT = Math.max(kart.boostT, 0.5 + kart.driftCharge * 0.8);
      events.push({ type: 'driftboost', kart, x: kart.x, y: kart.y });
    }
    kart.drifting = false;
    kart.driftCharge = 0;
  }

  kart.steerVis += (steer - kart.steerVis) * 0.2;
  kart.angle += turnRate * steer * dt;

  /* --- Velocity decomposition (body frame) ----------------------- */
  const cos = Math.cos(kart.angle);
  const sin = Math.sin(kart.angle);
  const fwd = kart.vx * cos + kart.vy * sin;
  const lat = -kart.vx * sin + kart.vy * cos;

  /* --- Lateral grip decay ---------------------------------------- */
  const newLat = lat * Math.exp(-currentGrip * dt);

  /* --- Acceleration ---------------------------------------------- */
  let accel = 0;
  if (input.throttle > 0) {
    accel = 300;
    if (kart.boostT > 0) accel += 420;
  } else if (input.throttle < 0) {
    accel = -500;
  }

  /* --- Rolling drag ---------------------------------------------- */
  const drag = 1 - 0.5 * dt;

  /* --- Speed caps ------------------------------------------------ */
  let cap = 435;
  if (kart.inkSlowT > 0) cap = 150;
  else if (kart.offTrack === 1) cap = surf.offTrackCap;
  else if (kart.offTrack === 2) cap = surf.waterCap;

  if (kart.boostT > 0) cap = kart.offTrack === 0 ? 590 : cap + 110;
  if (kart.tether && kart.offTrack === 0) cap = Math.max(cap, 575);

  const newFwd = (fwd + accel * dt) * drag;
  const cappedFwd = Math.max(-130, Math.min(cap, newFwd));

  /* --- Recompose world-space velocity ---------------------------- */
  kart.vx = cappedFwd * cos - newLat * sin;
  kart.vy = cappedFwd * sin + newLat * cos;
  kart.speed = Math.hypot(kart.vx, kart.vy);

  /* --- Off-track detection & splash events ----------------------- */
  const ns = nearestSample(track, kart.x, kart.y, kart.sampleIdx);
  const prevOff = kart.offTrack;
  if (ns.dist <= 86) kart.offTrack = 0;
  else if (ns.dist <= 150) kart.offTrack = 1;
  else kart.offTrack = 2;

  if (kart.offTrack === 2 && prevOff !== 2 && kart.speed > 50 && kart.splashCd <= 0) {
    kart.splashCd = 0.35;
    events.push({ type: 'splash', kart, x: kart.x, y: kart.y });
  }
  if (kart.splashCd > 0) kart.splashCd -= dt;

  /* --- Tether (anchor) activation -------------------------------- */
  if (input.anchor && !kart.anchorPrev) {
    const range = kart.magnetT > 0 ? 540 : 310;
    let bestPost = null;
    let bestDist = range;
    for (const post of track.posts) {
      const d = Math.hypot(kart.x - post.x, kart.y - post.y);
      if (d < bestDist) { bestDist = d; bestPost = post; }
    }
    if (bestPost) {
      const dx = kart.x - bestPost.x;
      const dy = kart.y - bestPost.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const rope = Math.max(95, Math.min(310, dist));
      kart.tether = {
        post: bestPost,
        rope,
        swept: 0,
        heldT: 0,
        prevAng: Math.atan2(kart.y - bestPost.y, kart.x - bestPost.x),
        slowT: 0
      };
      events.push({ type: 'tether', kart, x: kart.x, y: kart.y, shortcut: !!bestPost.shortcut });
    }
  }

  /* --- Tether physics -------------------------------------------- */
  if (kart.tether) {
    const t = kart.tether;
    t.heldT += dt;
    const dx = kart.x - t.post.x;
    const dy = kart.y - t.post.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angleToPost = Math.atan2(dy, dx);
    let dAng = angleToPost - t.prevAng;
    while (dAng > Math.PI) dAng -= TAU;
    while (dAng < -Math.PI) dAng += TAU;
    t.swept += Math.abs(dAng);
    t.prevAng = angleToPost;

    /* Constraint: do not exceed rope length */
    if (dist > t.rope && dist > 0.001) {
      const ratio = t.rope / dist;
      kart.x = t.post.x + dx * ratio;
      kart.y = t.post.y + dy * ratio;
      const nx = dx / dist;
      const ny = dy / dist;
      const vRad = kart.vx * nx + kart.vy * ny;
      if (vRad > 0) {
        kart.vx -= vRad * nx;
        kart.vy -= vRad * ny;
      }
    }

    /* Tangential acceleration along the circle around the post */
    const tLen = Math.sqrt(dx * dx + dy * dy) || 1;
    let tx = -dy / tLen;
    let ty = dx / tLen;
    if (tx * kart.vx + ty * kart.vy < 0) { tx = -tx; ty = -ty; }
    kart.vx += tx * 300 * dt;
    kart.vy += ty * 300 * dt;

    if (kart.speed < 55) t.slowT = (t.slowT || 0) + dt;
    else t.slowT = 0;

    /* Release tether */
    if (!input.anchor || t.heldT > 2.6 || t.slowT > 0.4) {
      const boostAmt = Math.min(1.7, Math.max(0.45, 0.45 + t.swept * 0.5));
      kart.boostT = Math.max(kart.boostT, boostAmt);
      kart.vx *= 1.16;
      kart.vy *= 1.16;
      events.push({ type: 'release', kart, x: kart.x, y: kart.y, swept: t.swept });
      kart.tether = null;
    }
  }

  if (!input.anchor) kart.anchorPrev = false;
  else kart.anchorPrev = true;

  /* --- Integrate position ---------------------------------------- */
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;

  /* --- Update track progress ------------------------------------- */
  const ns2 = nearestSample(track, kart.x, kart.y, kart.sampleIdx);
  const nSamp = track.samples.length;
  let delta = ns2.index - kart.sampleIdx;
  if (delta > nSamp / 2) delta -= nSamp;
  else if (delta < -nSamp / 2) delta += nSamp;
  kart.totalProgress += delta;
  kart.sampleIdx = ns2.index;
}

/* ------------------------------------------------------------------ */
/*  Convenience accessor                                               */
/* ------------------------------------------------------------------ */
function kartSpeed(kart) {
  return Math.hypot(kart.vx, kart.vy);
}

export { createKart, nearestSample, stepKart, kartSpeed };
