export function applyShot(race, name) {
  const track = race.track;
  const N = track.samples.length;
  const karts = race.karts;
  const player = karts[4];

  // Place a kart on the track at a given sample index with lateral offset.
  function place(kart, sampleFloat, lateral, spd, progressBase) {
    const idx = ((Math.floor(sampleFloat) % N) + N) % N;
    const s = track.samples[idx];
    kart.x = s.x + lateral * s.nx;
    kart.y = s.y + lateral * s.ny;
    kart.angle = Math.atan2(s.ty, s.tx);
    kart.vx = s.tx * spd;
    kart.vy = s.ty * spd;
    kart.sampleIdx = idx;
    kart.totalProgress = progressBase + sampleFloat;
    kart.speed = Math.abs(spd);
  }

  // Re-derive rank and lap for every kart from totalProgress.
  function recalcPositions() {
    const sorted = karts.map((k, i) => ({ k, i, p: k.totalProgress })).sort((a, b) => b.p - a.p);
    sorted.forEach((entry, rank) => {
      entry.k.position = rank + 1;
      entry.k.lap = Math.min(3, Math.max(1, Math.floor(entry.p / N) + 1));
    });
  }

  // Clear any lingering state before applying the shot.
  race.particles.length = 0;
  race.message = '';
  race.messageT = 0;

  switch (name) {

    // ---- COVER: anchor-swing setup, player drops in at apex with magnet ----
    case 'cover': {
      race.state = 'race';

      const apexPost = track.posts
        .filter(p => !p.shortcut)
        .sort((a, b) => Math.abs(track.samples[b.apexIndex].curv) - Math.abs(track.samples[a.apexIndex].curv))[0];
      const apexIdx = apexPost.apexIndex;

      // Player position and items
      place(player, apexIdx - 24, 30, 470, N);
      player.angle += 0.436;
      player.boostT = 0.8;
      player.item = 'magnet';
      player.drifting = true;
      player.driftCharge = 0.82;
      const dx = apexPost.x - player.x;
      const dy = apexPost.y - player.y;
      const dist = Math.hypot(dx, dy);
      player.tether = { post: apexPost, rope: Math.max(95, Math.min(310, dist)), swept: 0.8, heldT: 0.7, prevAng: player.angle };

      // AI karts spread around the apex
      place(karts[0], apexIdx + 26, -30, 500, N);
      place(karts[1], apexIdx - 34, -42, 450, N);
      place(karts[2], apexIdx - 56, 30, 440, N);
      place(karts[3], apexIdx - 80, -30, 430, N);
      place(karts[5], apexIdx - 126, 24, 425, N);
      place(karts[6], apexIdx - 156, -36, 420, N);
      place(karts[7], apexIdx - 186, 6, 415, N);

      recalcPositions();
      player.position = 2;
      player.lap = 2;

      // Respawn item orbs near the apex
      const row = track.itemRows[0];
      row.sIndex = ((apexIdx + 40) % N + N) % N;
      row.orbs.forEach((o, i) => {
        const s = track.samples[row.sIndex];
        const lat = [-54, -18, 18, 54][i % 4];
        o.x = s.x + lat * s.nx;
        o.y = s.y + lat * s.ny;
        o.taken = false;
        o.respawn = 0;
      });

      race.time = 74.2;
      race.message = 'ANCHOR SWING!';
      race.messageT = 1.2;
      race.camera.viewH = 470;
      race.camera.x = player.x + player.vx * 0.10;
      race.camera.y = player.y + player.vy * 0.10;

      // Boost & smoke particle bursts
      for (let i = 0; i < 15; i++) {
        race.particles.push({
          x: player.x - player.vx * 0.05 * i,
          y: player.y - player.vy * 0.05 * i,
          vx: -player.vx * 0.1 + (i % 2 ? 20 : -20),
          vy: -player.vy * 0.1 + (i % 2 ? 20 : -20),
          life: 0.6, maxLife: 0.6, size: 4,
          color: '#fff', type: 'boost', rot: 0
        });
      }
      for (let i = 0; i < 12; i++) {
        race.particles.push({
          x: player.x - player.vx * 0.045 * i + (i % 3 - 1) * 9,
          y: player.y - player.vy * 0.045 * i + (i % 2 ? 8 : -8),
          vx: -player.vx * 0.06,
          vy: -player.vy * 0.06 - 12,
          life: 0.8, maxLife: 0.8, size: 7 + i,
          color: 'rgba(235,240,245,0.75)', type: 'smoke', rot: 0
        });
      }
      break;
    }

    // ---- GRID: initial countdown formation ----
    case 'grid': {
      race.state = 'countdown';
      const lats = [-38, 38];
      karts.forEach((k, i) => {
        const row = Math.floor(i / 2);
        const lat = lats[i % 2];
        const sf = -18 - row * 17;
        place(k, sf, lat, 0, 0);
      });
      recalcPositions();
      race.countdownT = 1.4;
      race.time = 0;
      race.camera.viewH = 570;
      race.camera.x = karts.reduce((a, k) => a + k.x, 0) / karts.length - 55;
      race.camera.y = karts.reduce((a, k) => a + k.y, 0) / karts.length - 55;

      // Set up item orbs at sample 60
      const row0 = track.itemRows[0];
      row0.sIndex = 60;
      row0.orbs.forEach((o, i) => {
        const s = track.samples[60];
        const lat = [-54, -18, 18, 54][i % 4];
        o.x = s.x + lat * s.nx;
        o.y = s.y + lat * s.ny;
        o.taken = false;
        o.respawn = 0;
      });
      break;
    }

    // ---- SHORTCUT: player jumps ahead, hits an ink-bomb rival ----
    case 'shortcut': {
      race.state = 'race';
      const scPost = track.posts.find(p => p.shortcut);

      place(player, scPost.apexIndex - 10, 50, 480, N);
      player.tether = { post: scPost, rope: 150, swept: 0.6, heldT: 0.5, prevAng: player.angle };
      player.item = 'boost';

      // Rivals spread around shortcut
      place(karts[0], scPost.apexIndex + 44, -20, 490, N);
      place(karts[1], scPost.apexIndex + 22, 26, 485, N);
      place(karts[3], scPost.apexIndex - 58, 34, 440, N);
      place(karts[5], scPost.apexIndex - 84, -30, 435, N);
      place(karts[6], scPost.apexIndex - 112, 18, 430, N);
      place(karts[7], scPost.apexIndex - 140, -14, 425, N);

      const rival = karts[2];
      place(rival, scPost.apexIndex - 34, -44, 400, N);

      recalcPositions();

      // Ink explosion on rival kart 2
      rival.spinT = 0.55;
      rival.preSpinAngle = rival.angle;
      rival.angle += 2.44;
      rival.inkSlowT = 1.5;
      for (let i = 0; i < 10; i++) {
        race.particles.push({
          x: rival.x + Math.cos(i * 0.6) * 20,
          y: rival.y + Math.sin(i * 0.6) * 20,
          vx: Math.cos(i) * 10,
          vy: Math.sin(i) * 10,
          life: 0.8, maxLife: 0.8, size: 11,
          color: 'rgba(24,16,48,0.85)', type: 'ink', rot: 0
        });
      }
      for (let i = 0; i < 5; i++) {
        race.particles.push({
          x: rival.x,
          y: rival.y - 30 - i * 10,
          vx: (i % 2 ? 5 : -5),
          vy: -20,
          life: 1.0, maxLife: 1.0, size: 13,
          color: '#ffd60a', type: 'star', rot: i * 0.5
        });
      }

      race.time = 96.5;
      race.message = 'SHORTCUT!';
      race.messageT = 1.4;
      race.camera.viewH = 500;
      race.camera.x = (player.x + scPost.x) / 2 + player.vx * 0.08;
      race.camera.y = (player.y + scPost.y) / 2 + player.vy * 0.08;
      break;
    }

    // ---- FINISH: player crosses line in first place ----
    case 'finish': {
      race.state = 'race';

      place(player, N + 7, -14, 500, 2 * N);
      player.boostT = 1;
      player.item = 'shield';
      player.shieldT = 3;

      place(karts[0], N - 26, 34, 490, 2 * N);
      place(karts[1], N - 46, -36, 480, 2 * N);
      place(karts[2], N - 68, 18, 470, 2 * N);
      place(karts[3], N - 92, -20, 465, 2 * N);
      place(karts[5], N - 118, 30, 460, 2 * N);
      place(karts[6], N - 146, -28, 455, 2 * N);
      place(karts[7], N - 176, 10, 450, 2 * N);

      recalcPositions();
      player.lap = 3;

      // Confetti burst
      for (let i = 0; i < 48; i++) {
        race.particles.push({
          x: player.x + Math.cos(i * 1.2) * 50,
          y: player.y + Math.sin(i * 1.2) * 50,
          vx: Math.cos(i) * 30,
          vy: -Math.abs(Math.sin(i)) * 40 - 20,
          life: 1.5, maxLife: 1.5, size: 7,
          color: ['#f00', '#0f0', '#00f', '#ff0'][i % 4],
          type: 'confetti', rot: i * 0.7
        });
      }

      race.time = 151.8;
      race.message = 'FINISH \u2014 POS 1!';
      race.messageT = 1.6;
      race.camera.viewH = 480;
      race.camera.x = player.x + player.vx * 0.04;
      race.camera.y = player.y + player.vy * 0.04;
      break;
    }
  }
}
