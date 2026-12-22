/**
 * items-comeback.js
 * Handles item definitions, comeback weighting, usage logic, and orb pickup/respawn.
 * All game states are deterministic; items only modify kart properties or spawn events.
 */

export const ITEM_DEFS = {
  boost: { name: 'Boost Sail', color: '#ffcc00', desc: 'Instant speed burst' },
  magnet: { name: 'Anchor Magnet', color: '#00ccff', desc: 'Pulls nearby orbs' },
  ink: { name: 'Ink Squall', color: '#222222', desc: 'Spins target kart' },
  shield: { name: 'Shield Bubble', color: '#00ff88', desc: 'Blocks next hit' }
};

/**
 * Assigns an item to a kart based on current race position.
 * Implements comeback weighting so trailing karts get stronger utility items.
 */
export function grantItem(kart, position, rng) {
  let roll = rng();
  if (position === 1) {
    // Leader: defensive items
    if (roll < 0.45) kart.item = 'shield';
    else if (roll < 0.80) kart.item = 'ink';
    else kart.item = 'boost';
  } else if (position <= 3) {
    // Top 3: mixed offensive/utility
    if (roll < 0.35) kart.item = 'boost';
    else if (roll < 0.65) kart.item = 'ink';
    else if (roll < 0.85) kart.item = 'shield';
    else kart.item = 'magnet';
  } else if (position <= 6) {
    // Mid pack: utility focused
    if (roll < 0.40) kart.item = 'boost';
    else if (roll < 0.75) kart.item = 'magnet';
    else if (roll < 0.90) kart.item = 'ink';
    else kart.item = 'shield';
  } else {
    // Trailing: strong comeback items
    if (roll < 0.50) kart.item = 'magnet';
    else if (roll < 0.90) kart.item = 'boost';
    else kart.item = 'ink';
  }
  return kart.item;
}

/**
 * Consumes the kart's current item and applies its effect.
 * Returns true if an item was successfully used, false otherwise.
 */
export function useItem(kart, race, events) {
  if (!kart.item) return false;
  const type = kart.item;

  if (type === 'boost') {
    kart.boostT = Math.max(kart.boostT, 1.6);
    events.push({ type: 'boost', kart });
  } else if (type === 'magnet') {
    kart.magnetT = 9;
    events.push({ type: 'magnet', kart });
  } else if (type === 'shield') {
    kart.shieldT = 8;
    events.push({ type: 'shield', kart });
  } else if (type === 'ink') {
    // Find closest kart ahead within range
    let target = null;
    let minGap = Infinity;
    for (const rival of race.karts) {
      if (rival === kart) continue;
      const gap = rival.totalProgress - kart.totalProgress;
      if (gap > 0 && gap < 520 && gap < minGap) {
        minGap = gap;
        target = rival;
      }
    }

    if (target) {
      // Hit a specific rival
      if (target.shieldT > 0) {
        target.shieldT = 0;
        events.push({ type: 'shieldblock', kart: target });
      } else {
        target.spinT = 0.9;
        target.spinDir = (race.time * 10 | 0) % 2 === 0 ? 1 : -1;
        target.preSpinAngle = target.angle;
        events.push({ type: 'ink', kart: target });
        events.push({ type: 'spin', kart: target });
      }
    } else {
      // No target ahead: spray ink behind to slow pursuers
      for (const rival of race.karts) {
        if (rival === kart) continue;
        const gap = kart.totalProgress - rival.totalProgress;
        if (gap > 0 && gap < 200) {
          rival.inkSlowT = 2.2;
        }
      }
    }
  }

  kart.item = null;
  return true;
}

/**
 * Updates orb respawn timers and checks for pickup collisions.
 * Runs every frame during race state.
 */
export function updateItems(race, dt, events) {
  const karts = race.karts;
  const allOrbs = race.track.itemRows.flatMap(r => r.orbs);

  // Handle respawn timers
  for (const orb of allOrbs) {
    if (orb.taken) {
      orb.respawn -= dt;
      if (orb.respawn <= 0) {
        orb.taken = false;
        orb.respawn = 0;
      }
    }
  }

  // Skip pickup logic if not racing
  if (race.state !== 'race') return;

  // Compute positions for comeback weighting
  const sorted = [...karts].sort((a, b) => b.totalProgress - a.totalProgress);
  for (let i = 0; i < sorted.length; i++) sorted[i].position = i + 1;

  // Check pickups
  for (const kart of karts) {
    if (kart.item) continue; // Already holding an item
    for (const orb of allOrbs) {
      if (orb.taken) continue;
      const dx = kart.x - orb.x;
      const dy = kart.y - orb.y;
      if (dx * dx + dy * dy < 1600) { // dist < 40
        orb.taken = true;
        orb.respawn = 6;
        grantItem(kart, kart.position, race.rng);
        events.push({ type: 'pickup', kart, x: orb.x, y: orb.y, item: kart.item });
        break; // One item per frame per kart
      }
    }
  }
}
