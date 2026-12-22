export function spawnParticles(race, events) {
  const p = race.particles;
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i];
    switch (ev.type) {
      case 'release':
      case 'boost':
      case 'driftboost': {
        const n = ev.type === 'driftboost' ? 18 : ev.type === 'boost' ? 14 : 10;
        for (let j = 0; j < n; j++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 80 + Math.random() * 200;
          p.push({
            x: ev.x, y: ev.y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 0.3 + Math.random() * 0.5,
            maxLife: 0.8,
            size: 2 + Math.random() * 4,
            color: ev.type === 'boost' ? '#ffaa33' : '#ffffff',
            type: 'streak'
          });
        }
        for (let j = 0; j < 6; j++) {
          p.push({
            x: ev.x, y: ev.y,
            vx: (Math.random() - 0.5) * 120,
            vy: (Math.random() - 0.5) * 120,
            life: 0.2 + Math.random() * 0.3,
            maxLife: 0.5,
            size: 1 + Math.random() * 2,
            color: '#ffffcc',
            type: 'spark'
          });
        }
        break;
      }
      case 'pickup':
        for (let j = 0; j < 12; j++) {
          const a = (j / 12) * Math.PI * 2;
          p.push({
            x: ev.x, y: ev.y,
            vx: Math.cos(a) * 60,
            vy: Math.sin(a) * 60,
            life: 0.4, maxLife: 0.4,
            size: 3,
            color: '#ffdd44',
            type: 'spark'
          });
        }
        break;
      case 'ink':
        for (let j = 0; j < 15; j++) {
          p.push({
            x: ev.x + (Math.random() - 0.5) * 30,
            y: ev.y + (Math.random() - 0.5) * 30,
            vx: (Math.random() - 0.5) * 40,
            vy: (Math.random() - 0.5) * 40,
            life: 0.6 + Math.random() * 0.4,
            maxLife: 1.0,
            size: 8 + Math.random() * 12,
            color: '#1a0a2e',
            type: 'ink'
          });
        }
        for (let j = 0; j < 5; j++) {
          p.push({
            x: ev.x, y: ev.y,
            vx: (Math.random() - 0.5) * 80,
            vy: (Math.random() - 0.5) * 80,
            life: 0.8, maxLife: 0.8,
            size: 4,
            color: '#ffff00',
            type: 'star'
          });
        }
        break;
      case 'spin':
        for (let j = 0; j < 8; j++) {
          p.push({
            x: ev.x, y: ev.y,
            vx: (Math.random() - 0.5) * 60,
            vy: (Math.random() - 0.5) * 60,
            life: 0.5, maxLife: 0.5,
            size: 3,
            color: '#ffff00',
            type: 'star'
          });
        }
        break;
      case 'splash':
        for (let j = 0; j < 10; j++) {
          const a = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
          const sp = 50 + Math.random() * 100;
          p.push({
            x: ev.x, y: ev.y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 0.3 + Math.random() * 0.3,
            maxLife: 0.6,
            size: 2 + Math.random() * 3,
            color: '#88ccdd',
            type: 'spray'
          });
        }
        break;
      case 'tether':
        for (let j = 0; j < 6; j++) {
          p.push({
            x: ev.x, y: ev.y,
            vx: (Math.random() - 0.5) * 40,
            vy: (Math.random() - 0.5) * 40,
            life: 0.3, maxLife: 0.3,
            size: 2,
            color: '#ffdd88',
            type: 'spark'
          });
        }
        break;
      case 'finish': {
        const confettiColors = ['#ff4444', '#44ff44', '#4444ff', '#ffff44', '#ff44ff', '#44ffff'];
        for (let j = 0; j < 40; j++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 40 + Math.random() * 160;
          p.push({
            x: ev.x, y: ev.y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 60,
            life: 0.8 + Math.random() * 1.2,
            maxLife: 2.0,
            size: 3 + Math.random() * 5,
            color: confettiColors[Math.floor(Math.random() * 6)],
            type: 'confetti'
          });
        }
        break;
      }
      case 'shield':
        for (let j = 0; j < 10; j++) {
          const a = (j / 10) * Math.PI * 2;
          p.push({
            x: ev.x + Math.cos(a) * 20,
            y: ev.y + Math.sin(a) * 20,
            vx: Math.cos(a) * 30,
            vy: Math.sin(a) * 30,
            life: 0.4, maxLife: 0.4,
            size: 2,
            color: '#88ccff',
            type: 'spark'
          });
        }
        break;
    }
  }
  while (p.length > 420) p.splice(0, p.length - 420);
}

export function drawWorld(ctx, race, W, H, time) {
  const tr = race.track;
  const sf = tr.surface;
  const karts = race.karts;
  const player = race.player;
  const cam = race.camera;
  const samples = tr.samples;
  const halfW = tr.halfWidth;
  const posts = tr.posts;
  const itemRows = tr.itemRows;
  const viewH = cam.viewH || 640;
  const scale = H / viewH;
  const ox = W / 2 - cam.x * scale;
  const oy = H / 2 - cam.y * scale;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);

  // ── Sea background ──
  const seaGrad = ctx.createLinearGradient(cam.x, cam.y - 1500, cam.x, cam.y + 1500);
  seaGrad.addColorStop(0, sf.sky);
  seaGrad.addColorStop(0.3, sf.water);
  seaGrad.addColorStop(1, sf.waterDeep);
  ctx.fillStyle = seaGrad;
  ctx.fillRect(cam.x - 2000, cam.y - 2000, 4000, 4000);

  // ── Wave arcs (parallax 0.6) ──
  ctx.strokeStyle = 'rgba(190,240,245,0.28)';
  ctx.lineWidth = 3;
  const waveOff = time * 0.4;
  for (let i = 0; i < 30; i++) {
    const wx = cam.x + ((i * 137 + waveOff * 60) % 3000) - 1500;
    const wy = cam.y + ((i * 211 + waveOff * 30) % 2500) - 1250;
    ctx.beginPath();
    ctx.arc(wx, wy, 16 + (i % 5) * 7, Math.PI * 1.08, Math.PI * 1.72);
    ctx.stroke();
  }

  // ── Foam specks ──
  ctx.fillStyle = 'rgba(200,230,240,0.25)';
  for (let i = 0; i < 80; i++) {
    const fx = cam.x + ((i * 97 + Math.sin(time + i) * 10) % 2800) - 1400;
    const fy = cam.y + ((i * 143 + Math.cos(time * 0.7 + i) * 8) % 2200) - 1100;
    ctx.fillRect(fx, fy, 2, 2);
  }

  // ── Sand island (stroke centreline) ──
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(samples[0].x, samples[0].y);
  for (let i = 1; i < samples.length; i++) ctx.lineTo(samples[i].x, samples[i].y);
  ctx.closePath();
  ctx.strokeStyle = sf.sand;
  ctx.lineWidth = halfW * 2 + 104;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = sf.sand.replace(')', ',0.7)').replace('rgb', 'rgba');
  ctx.lineWidth = halfW * 2 + 64;
  ctx.stroke();

  // ── Foam edge ──
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = halfW * 2 + 112;
  ctx.setLineDash([8, 12]);
  ctx.lineDashOffset = -time * 30;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // ── Curb (white wide) ──
  ctx.beginPath();
  ctx.moveTo(samples[0].x, samples[0].y);
  for (let i = 1; i < samples.length; i++) ctx.lineTo(samples[i].x, samples[i].y);
  ctx.closePath();
  ctx.strokeStyle = '#e8e8e8';
  ctx.lineWidth = halfW * 2 + 16;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // ── Asphalt ──
  ctx.strokeStyle = sf.asphalt;
  ctx.lineWidth = halfW * 2;
  ctx.stroke();

  // ── Curb stripes: alternating red/white quads on both edges ──
  for (let i = 0; i < samples.length; i += 6) {
    const a = samples[i];
    const b = samples[(i + 6) % samples.length];
    ctx.fillStyle = (Math.floor(i / 6) % 2 === 0) ? '#d92b2b' : '#f7f3e8';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(a.x + a.nx * halfW * side, a.y + a.ny * halfW * side);
      ctx.lineTo(b.x + b.nx * halfW * side, b.y + b.ny * halfW * side);
      ctx.lineTo(b.x + b.nx * (halfW + 13) * side, b.y + b.ny * (halfW + 13) * side);
      ctx.lineTo(a.x + a.nx * (halfW + 13) * side, a.y + a.ny * (halfW + 13) * side);
      ctx.closePath();
      ctx.fill();
    }
  }

  // ── Inner sheen ──
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = halfW * 2 - 26;
  ctx.stroke();

  // ── Centre dashes ──
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 2;
  ctx.setLineDash([20, 30]);
  ctx.stroke();
  ctx.setLineDash([]);

  // ── Wet sheen for rain surface ──
  if (sf.name && sf.name.toLowerCase().includes('rain')) {
    ctx.strokeStyle = 'rgba(200,220,255,0.1)';
    ctx.lineWidth = halfW * 2;
    ctx.stroke();
  }

  // ── Tide water blobs ──
  if (sf.name && sf.name.toLowerCase().includes('tide')) {
    for (let i = 0; i < samples.length; i += 12) {
      const s = samples[i];
      const hash = (i * 7 + 3) % 5;
      if (hash < 2) {
        const dx = s.nx * (halfW + 30 + Math.sin(time + i) * 10);
        const dy = s.ny * (halfW + 30 + Math.sin(time + i) * 10);
        ctx.fillStyle = 'rgba(80,140,180,0.3)';
        ctx.beginPath();
        ctx.arc(s.x + dx, s.y + dy, 25 + Math.sin(time * 2 + i) * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ── Chevrons at high curvature ──
  ctx.fillStyle = 'rgba(255,220,50,0.5)';
  for (let i = 0; i < samples.length; i += 90) {
    const s = samples[i];
    if (Math.abs(s.curv) > 0.008) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.atan2(s.ty, s.tx));
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-6, -7);
      ctx.lineTo(-6, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // ── Start line (checker band at sample 0) ──
  const startS = samples[0];
  const startTx = startS.tx;
  const startTy = startS.ty;
  const startNx = startS.nx;
  const startNy = startS.ny;
  const checks = 8;
  const checkW = (halfW * 2) / checks;
  for (let c = 0; c < checks; c++) {
    for (let r = 0; r < 2; r++) {
      const lat0 = -halfW + c * checkW;
      const lat1 = lat0 + checkW;
      const lon0 = (r - 1) * 13;
      const lon1 = lon0 + 13;
      ctx.fillStyle = (c + r) % 2 === 0 ? '#ffffff' : '#1c2733';
      ctx.beginPath();
      ctx.moveTo(startS.x + startNx * lat0 + startTx * lon0, startS.y + startNy * lat0 + startTy * lon0);
      ctx.lineTo(startS.x + startNx * lat1 + startTx * lon0, startS.y + startNy * lat1 + startTy * lon0);
      ctx.lineTo(startS.x + startNx * lat1 + startTx * lon1, startS.y + startNy * lat1 + startTy * lon1);
      ctx.lineTo(startS.x + startNx * lat0 + startTx * lon1, startS.y + startNy * lat0 + startTy * lon1);
      ctx.closePath();
      ctx.fill();
    }
  }

  // ── Flag poles ──
  for (let side = -1; side <= 1; side += 2) {
    const px = startS.x + startNx * (halfW + 20) * side;
    const py = startS.y + startNy * (halfW + 20) * side;
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py - 60);
    ctx.stroke();

    // Checkered flag
    ctx.save();
    ctx.translate(px, py - 60);
    ctx.rotate(0.2 + Math.sin(time * 3) * 0.1);
    for (let fc = 0; fc < 4; fc++) {
      for (let fr = 0; fr < 2; fr++) {
        ctx.fillStyle = (fc + fr) % 2 === 0 ? '#fff' : '#222';
        ctx.fillRect(fc * 8, fr * 8, 8, 8);
      }
    }
    ctx.restore();
  }

  // ── Infield decorations ──
  if (!tr._decor) {
    tr._decor = [];
    for (let i = 0; i < samples.length; i += 12) {
      const s = samples[i];
      const hash = (i * 13 + 7) % 7;
      if (hash === 0) {
        const dist = 190 + ((i * 31) % 130);
        const side = (i % 2 === 0) ? 1 : -1;
        const dx = s.nx * dist * side;
        const dy = s.ny * dist * side;
        let minDist = 9999;
        for (let j = 0; j < samples.length; j += 12) {
          const ds = samples[j];
          const d = Math.hypot(ds.x - (s.x + dx), ds.y - (s.y + dy));
          if (d < minDist) minDist = d;
        }
        if (minDist > halfW + 70) {
          tr._decor.push({ x: s.x + dx, y: s.y + dy, type: 'palm', hash: i });
        }
      } else if (hash === 1) {
        const dist = 200 + ((i * 41) % 120);
        const side = (i % 2 === 0) ? -1 : 1;
        const dx = s.nx * dist * side;
        const dy = s.ny * dist * side;
        let minDist = 9999;
        for (let j = 0; j < samples.length; j += 12) {
          const ds = samples[j];
          const d = Math.hypot(ds.x - (s.x + dx), ds.y - (s.y + dy));
          if (d < minDist) minDist = d;
        }
        if (minDist > halfW + 70) {
          tr._decor.push({ x: s.x + dx, y: s.y + dy, type: 'buoy', hash: i });
        }
      }
    }
  }
  for (const d of tr._decor) {
    if (d.type === 'palm') {
      ctx.strokeStyle = '#8B6914';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x, d.y - 30);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e9e57';
      ctx.lineCap = 'round';
      for (let f = 0; f < 6; f++) {
        const fa = (f / 6) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y - 30);
        ctx.quadraticCurveTo(d.x + Math.cos(fa) * 20, d.y - 30 + Math.sin(fa) * 20 - 6,
                             d.x + Math.cos(fa) * 30, d.y - 30 + Math.sin(fa) * 30 + 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a4a21';
      ctx.beginPath();
      ctx.arc(d.x, d.y - 30, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.type === 'buoy') {
      ctx.fillStyle = '#cc3333';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(d.x - 6, d.y - 2, 12, 4);
    }
  }

  // ── Item orbs ──
  for (const row of itemRows) {
    for (const orb of row.orbs) {
      if (orb.taken) continue;
      const bob = Math.sin(time * 3 + orb.x * 0.01) * 3;
      const oy2 = orb.y + bob;

      // Glow
      const glow = ctx.createRadialGradient(orb.x, oy2, 5, orb.x, oy2, 25);
      glow.addColorStop(0, 'rgba(255,220,100,0.4)');
      glow.addColorStop(1, 'rgba(255,220,100,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(orb.x, oy2, 25, 0, Math.PI * 2);
      ctx.fill();

      // Pearl
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(orb.x, oy2, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8b34b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rotating dashed ring
      ctx.save();
      ctx.translate(orb.x, oy2);
      ctx.rotate(time * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Star icon
      ctx.fillStyle = '#f59e0b';
      drawStar(ctx, orb.x, oy2, 8, 4);

      // Highlight
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(orb.x - 5, oy2 - 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ── Anchor posts ──
  for (const post of posts) {
    const isShortcut = post.shortcut;
    const r = isShortcut ? 22 : post.r || 16;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(post.x + 4, post.y + 4, r + 2, r * 0.6 + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brass disc
    const brassGrad = ctx.createRadialGradient(post.x - 3, post.y - 3, 2, post.x, post.y, r);
    brassGrad.addColorStop(0, '#ffdd88');
    brassGrad.addColorStop(1, '#aa8833');
    ctx.fillStyle = brassGrad;
    ctx.beginPath();
    ctx.arc(post.x, post.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Dark ring
    ctx.strokeStyle = '#554422';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner hub
    ctx.fillStyle = '#886622';
    ctx.beginPath();
    ctx.arc(post.x, post.y, r * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Pennant flag
    const flagCol = posts.indexOf(post) % 2 === 0 ? '#cc3333' : '#3366cc';
    ctx.fillStyle = flagCol;
    ctx.beginPath();
    ctx.moveTo(post.x, post.y - r - 2);
    ctx.lineTo(post.x, post.y - r - 25);
    ctx.lineTo(post.x + 12, post.y - r - 12);
    ctx.closePath();
    ctx.fill();

    // Pole
    ctx.strokeStyle = '#665533';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(post.x, post.y - r - 2);
    ctx.lineTo(post.x, post.y - r - 25);
    ctx.stroke();

    // Anchor glyph
    ctx.strokeStyle = '#443311';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(post.x, post.y - 2, r * 0.25, 0, Math.PI);
    ctx.moveTo(post.x - r * 0.25, post.y - 2);
    ctx.lineTo(post.x - r * 0.25, post.y + r * 0.3);
    ctx.moveTo(post.x + r * 0.25, post.y - 2);
    ctx.lineTo(post.x + r * 0.25, post.y + r * 0.3);
    ctx.moveTo(post.x - r * 0.35, post.y + r * 0.3);
    ctx.lineTo(post.x + r * 0.35, post.y + r * 0.3);
    ctx.stroke();

    // Shortcut: gold, bigger, star above
    if (isShortcut) {
      ctx.strokeStyle = '#ffdd00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(post.x, post.y, r + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffdd00';
      drawStar(ctx, post.x, post.y - r - 30, 8, 5);
    }

    // Player tether range pulse
    if (player && !isShortcut) {
      const dist = Math.hypot(player.x - post.x, player.y - post.y);
      if (dist < 310 && !player.tether) {
        const pulse = 0.5 + Math.sin(time * 5) * 0.5;
        ctx.strokeStyle = `rgba(255,255,255,${0.3 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(post.x, post.y, r + 6 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // ── Ropes ──
  for (const kart of karts) {
    if (!kart.tether) continue;
    const post = kart.tether.post;
    const isPlayer = kart.isPlayer;
    ctx.strokeStyle = isPlayer ? 'rgba(255,240,200,0.9)' : 'rgba(200,190,160,0.7)';
    ctx.lineWidth = isPlayer ? 5 : 3;
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.moveTo(kart.x, kart.y);
    ctx.lineTo(post.x, post.y);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Hook dot at post
    ctx.fillStyle = isPlayer ? '#ffdd88' : '#aa9966';
    ctx.beginPath();
    ctx.arc(post.x, post.y, isPlayer ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── Karts sorted by y ──
  const sortedKarts = [...karts].sort((a, b) => a.y - b.y);
  for (const kart of sortedKarts) {
    drawKart(ctx, kart, time);
  }

  // ── Particles ──
  for (const pt of race.particles) {
    const alpha = pt.life / pt.maxLife;
    ctx.globalAlpha = alpha;

    if (pt.type === 'streak') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = pt.size;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - pt.vx * 0.02, pt.y - pt.vy * 0.02);
      ctx.stroke();
    } else if (pt.type === 'spray') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.type === 'smoke') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (1 + (1 - alpha) * 2), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.type === 'spark') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    } else if (pt.type === 'ink') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.type === 'confetti') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(time * 5 + pt.vx);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
      ctx.restore();
    } else if (pt.type === 'star') {
      ctx.fillStyle = pt.color;
      drawStar(ctx, pt.x, pt.y, pt.size, 4);
    }

    ctx.globalAlpha = 1;
  }

  // ── Rain overlay ──
  if (sf.name && sf.name.toLowerCase().includes('rain')) {
    ctx.save();
    ctx.strokeStyle = 'rgba(150,180,220,0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      const rx = cam.x + ((i * 73 + time * 200) % 2600) - 1300;
      const ry = cam.y + ((i * 113 + time * 300) % 1800) - 900;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 10, ry + 20);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(40,60,80,0.15)';
    ctx.fillRect(cam.x - 2000, cam.y - 2000, 4000, 4000);
    ctx.restore();
  }

  // ── Vignette ──
  const vigGrad = ctx.createRadialGradient(cam.x, cam.y, viewH * 0.3, cam.x, cam.y, viewH * 0.9);
  vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
  vigGrad.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = vigGrad;
  ctx.fillRect(cam.x - 2000, cam.y - 2000, 4000, 4000);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function drawKart(ctx, kart, time) {
  // ── Soft shadow (world space, offset +4,+5, rotated) ──
  ctx.save();
  ctx.translate(kart.x + 4, kart.y + 5);
  ctx.rotate(kart.angle);
  ctx.beginPath();
  ctx.ellipse(0, 0, 36, 24, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.rotate(kart.angle);

  const speed = Math.sqrt(kart.vx * kart.vx + kart.vy * kart.vy);
  const billow = Math.sin(time * 0.015 + speed * 0.06) * 5;

  // ── Wheels ──
  function drawWheel(x, y, w, h, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r);
    roundRect(ctx, -w / 2, -h / 2, w, h, 2);
    ctx.fillStyle = '#1a1a1a';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawWheel(20, 19, 14, 8, kart.steerVis * 0.45);
  drawWheel(20, -19, 14, 8, kart.steerVis * 0.45);
  drawWheel(-20, 19, 14, 8, 0);
  drawWheel(-20, -19, 14, 8, 0);

  // ── Hull: flat stern -X, pointed nose +X, length 62, width 36 ──
  ctx.beginPath();
  ctx.moveTo(-31, -18);
  ctx.lineTo(31, 0);
  ctx.lineTo(-31, 18);
  ctx.closePath();
  ctx.fillStyle = kart.color;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = darkenColor(kart.color, 0.6);
  ctx.stroke();

  // ── Deck inset ──
  ctx.beginPath();
  ctx.moveTo(-28, -14);
  ctx.lineTo(26, 0);
  ctx.lineTo(-28, 14);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fill();

  // ── Brass nose tip ──
  ctx.beginPath();
  ctx.ellipse(30, 0, 3, 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#b5a642';
  ctx.fill();

  // ── Big sail ──
  const sailFill = kart.color;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(-26, -30);
  ctx.quadraticCurveTo(-38 + billow, -10, -24, 6);
  ctx.closePath();
  ctx.fillStyle = sailFill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#111';
  ctx.stroke();

  // ── Bold stripe across sail ──
  ctx.beginPath();
  ctx.moveTo(-2, -18);
  ctx.quadraticCurveTo(-20, -12, -22, 0);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.stroke();

  // ── Boom & Mast ──
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(-24, 6);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#5c4033';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(2, -34);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#444';
  ctx.stroke();

  // ── Driver ──
  ctx.beginPath();
  ctx.arc(-8, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-8, 0, 8, -0.6, 0.6);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-4, 0, 4, 1.1, 2.0);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#222';
  ctx.stroke();

  // ── Number roundel ──
  ctx.beginPath();
  ctx.arc(-20, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();

  // ── Boost effects ──
  if (kart.boostT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, kart.boostT * 0.4);
    for (let i = 0; i < 4; i++) {
      const y = -12 + i * 8;
      ctx.beginPath();
      ctx.moveTo(-36 - i * 2, y);
      ctx.lineTo(-58 - i * 4, y);
      ctx.lineWidth = 2;
      ctx.strokeStyle = i % 2 ? '#fff' : '#ffd700';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(-26, -30);
    ctx.quadraticCurveTo(-38 + billow, -10, -24, 6);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffd700';
    ctx.stroke();
    ctx.restore();
  }

  // ── Shield ──
  if (kart.shieldT > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(80,160,255,0.2)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(120,200,255,0.6)';
    ctx.stroke();
  }

  // ── Magnet ──
  if (kart.magnetT > 0) {
    ctx.save();
    ctx.translate(0, -38);
    ctx.fillStyle = '#e00';
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-6, 4);
    ctx.arc(0, 4, 6, Math.PI, 0, false);
    ctx.lineTo(6, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-3, -2, 6, 4);
    ctx.restore();
  }

  // ── Ink blobs ──
  if (kart.inkSlowT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.6, kart.inkSlowT * 0.25);
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.ellipse(5, 10, 12, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-10, -8, 10, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // ── Spin stars (world space) ──
  if (kart.spinT > 0) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = time * 0.006 + i * Math.PI * 2 / 3;
      drawStar(ctx, kart.x + Math.cos(a) * 45, kart.y + Math.sin(a) * 45, 6, 5);
      ctx.fillStyle = '#ffd700';
      ctx.fill();
    }
    ctx.restore();
  }

  // ── Player UI (world space) ──
  if (kart.isPlayer) {
    ctx.beginPath();
    ctx.ellipse(kart.x, kart.y + 22, 20, 10, kart.angle, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    roundRect(ctx, kart.x - 18, kart.y - 54, 36, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('YOU', kart.x, kart.y - 46);

    if (kart.drifting && kart.driftCharge > 0) {
      const w = 40 * (kart.driftCharge / 100);
      ctx.fillStyle = '#333';
      roundRect(ctx, kart.x - 20, kart.y + 28, 40, 4, 2);
      ctx.fill();
      ctx.fillStyle = '#0ff';
      roundRect(ctx, kart.x - 20, kart.y + 28, w, 4, 2);
      ctx.fill();
    }
  }
}

function drawStar(ctx, cx, cy, r, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? r : r * 0.4;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function darkenColor(hex, factor) {
  if (hex.startsWith('rgb')) {
    const m = hex.match(/(\d+)/g);
    if (m) {
      return `rgb(${Math.floor(m[0] * factor)},${Math.floor(m[1] * factor)},${Math.floor(m[2] * factor)})`;
    }
  }
  return hex;
}
