import { kartSpeed } from './kart-physics.js';

/**
 * Computes AI steering, throttle, drift, tether, and item usage for a rival kart.
 * @param {Object} kart - The rival kart state object.
 * @param {Object} race - The shared race state object.
 * @param {number} dt - Delta time in seconds.
 * @returns {{ throttle: number, steer: number, drift: boolean, anchor: boolean, item: boolean }}
 */
export function aiInput(kart, race, dt) {
  const input = { throttle: 1, steer: 0, drift: false, anchor: false, item: false };
  const track = race.track;
  const samples = track.samples;
  const N = samples.length;
  const speed = kartSpeed(kart);
  const player = race.player;

  // 1. Spin / Finished recovery state
  if (kart.spinT > 0 || kart.finished) {
    input.throttle = 0.3;
    const idx = ((Math.round(kart.sampleIdx) % N) + N) % N;
    const target = samples[idx];
    const dx = target.x - kart.x;
    const dy = target.y - kart.y;
    const targetAngle = Math.atan2(dy, dx);
    let diff = targetAngle - kart.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    input.steer = Math.sign(diff);
    return input;
  }

  // 2. Lookahead target calculation
  const lookahead = 26 + speed * 0.11;
  const targetIdx = ((Math.floor(kart.sampleIdx + lookahead) % N) + N) % N;
  const target = samples[targetIdx];
  const tx = target.x;
  const ty = target.y;

  // 3. Lateral offset & Apex steering
  const laneOffset = Math.sin(race.time * 0.3 + kart.aiSeed) * 34;
  const curvAhead = Math.abs(samples[(targetIdx + 10) % N].curv);
  let steerDir = Math.sign(kart.lane);
  if (curvAhead > 0.0035) steerDir = -steerDir;
  const ox = -Math.sin(kart.angle) * laneOffset * steerDir;
  const oy = Math.cos(kart.angle) * laneOffset * steerDir;
  const txAdj = tx + ox;
  const tyAdj = ty + oy;

  // 4. Steering calculation
  let angleDiff = Math.atan2(tyAdj - kart.y, txAdj - kart.x) - kart.angle;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
  input.steer = Number.isFinite(angleDiff) ? Math.max(-1, Math.min(1, angleDiff * 2.2)) : 0;

  // 5. Drift logic
  if (Math.abs(input.steer) > 0.75 && speed > 260 && curvAhead > 0.0035) {
    if (kart.aiDriftT === undefined) kart.aiDriftT = 0;
    kart.aiDriftT += dt;
    if (kart.aiDriftT < 0.8) input.drift = true;
    else kart.aiDriftT = 0;
  } else {
    kart.aiDriftT = 0;
  }

  // 6. Anchor / Tether logic
  let bestPost = null;
  let bestDot = -1;
  for (const post of track.posts) {
    const dx = post.x - kart.x;
    const dy = post.y - kart.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 250) continue;
    const dot = (dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle)) / dist;
    if (dot > 0.2 && dot > bestDot) {
      bestDot = dot;
      bestPost = post;
    }
  }

  const isShortcut = bestPost && bestPost.shortcut;
  const deterministicPattern = Math.sin(race.time * 0.7 + kart.aiSeed * 13.37) > 0;
  const takeShortcut = isShortcut && kart.skill > 0.93 && deterministicPattern;
  const wantAnchor = bestPost && (bestDot > 0.3 || takeShortcut) && curvAhead > 0.0022;

  if (kart.tether) {
    // Hold the swing until swept enough, then let go for the slingshot
    input.anchor = kart.tether.swept <= 0.9 + (kart.aiSeed % 5) * 0.12;
  } else if (wantAnchor) {
    input.anchor = true;
  }

  // 7. Throttle & Brake
  input.throttle = 1;
  if (curvAhead > 0.006 && speed > 330 && !kart.tether) {
    input.throttle -= 0.4;
  }

  // 8. Rubber banding
  const gap = player.totalProgress - kart.totalProgress;
  const pace = Math.max(0.93, Math.min(1.07, 1 + gap * 0.00035));
  const maxSpeed = 435 * kart.skill * pace;
  if (speed > maxSpeed && !kart.boostT && !kart.tether) {
    input.throttle = 0.15;
  }

  // 9. Collision avoidance
  for (const other of race.karts) {
    if (other === kart) continue;
    const dx = other.x - kart.x;
    const dy = other.y - kart.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 55 && dist > 0.5) {
      const dotAhead = (dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle)) / dist;
      if (dotAhead > 0.5) {
        input.steer = -Math.sign(kart.angle - Math.atan2(dy, dx));
      }
    }
  }

  // 10. Item usage
  if (kart.item) {
    if (kart.aiItemAt === undefined) kart.aiItemAt = race.time;
    const itemDelay = 2.5 + (kart.aiSeed % 4);
    if (race.time - kart.aiItemAt > itemDelay) {
      if (kart.item === 'ink') {
        for (const o of race.karts) {
          if (o.totalProgress - kart.totalProgress < 420 && o.totalProgress > kart.totalProgress) {
            input.item = true;
            kart.wantItem = true;
            break;
          }
        }
      } else if (kart.item === 'boost') {
        if (curvAhead < 0.0015) {
          input.item = true;
          kart.wantItem = true;
        }
      } else {
        input.item = true;
        kart.wantItem = true;
      }
      if (input.item) kart.aiItemAt = race.time;
    }
  }

  return input;
}
