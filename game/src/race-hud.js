import { ITEM_DEFS } from './items-comeback.js';

// Scale helper: ratio of current width to the 1280 design width.
const SC = (W) => W / 1280;

// Format a raw second-count into m:ss.d.
const formatTime = (t) => {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const d = Math.floor((t % 1) * 10);
  return `${m}:${s < 10 ? '0' : ''}${s}.${d}`;
};

// Draw a rounded info-pill with main text, optional subtitle, and accent color.
const drawPill = (ctx, x, y, w, h, text, subtext, fs, sfs, color = '#e8b34b') => {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = 'rgba(10, 40, 50, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 179, 75, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = `bold ${fs}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 4;
  ctx.fillStyle = '#fff';
  ctx.fillText(text, x + 12, y + h / 2 - (subtext ? 8 : 0));
  if (subtext) {
    ctx.font = `${sfs}px system-ui, sans-serif`;
    ctx.fillStyle = '#ccc';
    ctx.fillText(subtext, x + 12, y + h / 2 + 12);
  }
  ctx.restore();
};

// Render a type-specific item icon at (x, y) with the given pixel size.
const drawItemIcon = (ctx, x, y, size, type) => {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 26;
  ctx.scale(s, s);
  if (type === 'boost') {
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(10, 8);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fillStyle = '#4ade80';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (type === 'magnet') {
    ctx.lineWidth = 7;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-7, 10);
    ctx.lineTo(-7, -2);
    ctx.arc(0, -2, 7, Math.PI, 0);
    ctx.lineTo(7, 10);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-10.5, 6, 7, 6);
    ctx.fillRect(3.5, 6, 7, 6);
  } else if (type === 'ink') {
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(10, 0, 0, 12);
    ctx.quadraticCurveTo(-10, 0, 0, -10);
    ctx.closePath();
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (type === 'shield') {
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
};

// Draw the minimap inside a rounded clip region.
const drawMinimap = (ctx, race, x, y, w, h) => {
  const track = race.track;
  if (!track || !track.samples.length) return;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.clip();
  ctx.fillStyle = 'rgba(10, 40, 50, 0.82)';
  ctx.fillRect(x, y, w, h);

  const b = track.bounds;
  const pad = 10;
  const sx = (w - pad * 2) / (b.maxX - b.minX);
  const sy = (h - pad * 2) / (b.maxY - b.minY);
  const sc = Math.min(sx, sy);
  const ox = x + (w - (b.maxX - b.minX) * sc) / 2;
  const oy = y + (h - (b.maxY - b.minY) * sc) / 2;

  ctx.beginPath();
  ctx.moveTo(ox + (track.samples[0].x - b.minX) * sc, oy + (track.samples[0].y - b.minY) * sc);
  for (let i = 1; i < track.samples.length; i++) {
    ctx.lineTo(ox + (track.samples[i].x - b.minX) * sc, oy + (track.samples[i].y - b.minY) * sc);
  }
  ctx.closePath();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.stroke();

  for (const p of track.posts) {
    ctx.beginPath();
    ctx.arc(ox + (p.x - b.minX) * sc, oy + (p.y - b.minY) * sc, 3, 0, Math.PI * 2);
    ctx.fillStyle = p.shortcut ? '#fbbf24' : '#e8b34b';
    ctx.fill();
  }

  for (const k of race.karts) {
    ctx.beginPath();
    ctx.arc(ox + (k.x - b.minX) * sc, oy + (k.y - b.minY) * sc, k.isPlayer ? 5 : 3, 0, Math.PI * 2);
    ctx.fillStyle = k.isPlayer ? '#fff' : k.color;
    ctx.fill();
    if (k.isPlayer) {
      ctx.strokeStyle = '#e8b34b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
};

// Main HUD draw — shown during countdown and race.
export function drawHud(ctx, race, W, H) {
  if (race.state !== 'race' && race.state !== 'countdown') return;
  const s = SC(W);
  const p = race.karts.find(k => k.isPlayer);
  if (!p) return;

  const speed = Math.round(p.speed * 0.32);
  const lap = p.lap || 1;
  const pos = p.position || 1;
  const total = race.karts.length;

  // Top-left lap card
  drawPill(ctx, 18 * s, 16 * s, 262 * s, 66 * s, `LAP ${lap}/3`, `${race.track.layoutName} · ${race.track.surfaceName}`, 40 * s, 16 * s);

  // Top-right position + time card
  drawPill(ctx, (1280 - 18 - 196) * s, 16 * s, 196 * s, 66 * s, `POS ${pos}/${total}`, formatTime(race.time), 40 * s, 20 * s);

  // Center message with subtle pulse
  if (race.message && race.messageT > 0) {
    ctx.save();
    ctx.translate(640 * s, 56 * s);
    const scale = 1 + Math.sin(race.messageT * 10) * 0.05 * Math.max(0, race.messageT);
    ctx.scale(scale, scale);
    ctx.font = `bold 44px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#fff';
    ctx.fillText(race.message, 0, 0);
    ctx.restore();
  }

  // Bottom-left minimap
  drawMinimap(ctx, race, 18 * s, (720 - 130 - 18) * s, 180 * s, 130 * s);

  // Bottom-center variant strip
  const stripW = 640 * s;
  const stripX = (1280 - stripW) / 2;
  const stripY = 656 * s;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(stripX, stripY, stripW, 52 * s, 10);
  ctx.fillStyle = 'rgba(10, 40, 50, 0.82)';
  ctx.fill();
  ctx.font = `bold 16px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 3;
  ctx.fillText('8 TRACKS x 6 ANCHOR PATTERNS x 8 ITEM GRIDS x 3 SURFACES = 1,152 VARIANTS', stripX + stripW / 2, stripY + 18 * s);
  ctx.font = `14px system-ui, sans-serif`;
  ctx.fillStyle = '#e8b34b';
  ctx.fillText(`${race.track.layoutName} · ${race.track.anchorName} · ${race.track.itemName} · ${race.track.surfaceName}`, stripX + stripW / 2, stripY + 38 * s);
  ctx.restore();

  // Bottom-right: item box
  const itemX = (1280 - 18 - 140) * s;
  const itemY = (720 - 18 - 92) * s;
  drawPill(ctx, itemX, itemY, 140 * s, 92 * s, '', '', 14 * s, 14 * s);
  if (p.item) {
    drawItemIcon(ctx, itemX + 70 * s, itemY + 38 * s, 76 * s, p.item);
    ctx.font = `15px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(ITEM_DEFS[p.item]?.name || p.item, itemX + 70 * s, itemY + 78 * s);
  } else {
    ctx.font = `15px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#666';
    ctx.fillText('NO ITEM', itemX + 70 * s, itemY + 46 * s);
  }

  // Speed readout in its own pill above the item box (never bare over track)
  const speedY = itemY - 48 * s;
  drawPill(ctx, itemX, speedY, 140 * s, 40 * s, '', '', 14 * s, 14 * s);
  ctx.font = `bold 26px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${speed} kn`, itemX + 70 * s, speedY + 17 * s);

  // Drift charge bar along the bottom edge of the speed pill
  if (p.drifting || p.driftCharge > 0) {
    const barW = 124 * s;
    const barH = 6 * s;
    const barX = itemX + 8 * s;
    const barY = speedY + 31 * s;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#e8b34b';
    ctx.fillRect(barX, barY, barW * p.driftCharge, barH);
  }

  // Magnet and shield cooldown timers (left of item box)
  let timerX = itemX - 10 * s;
  let timerY = itemY + 20 * s;
  if (p.magnetT > 0) {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(timerX, timerY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `10px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(Math.ceil(p.magnetT), timerX, timerY + 3);
    timerX -= 16 * s;
  }
  if (p.shieldT > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(timerX, timerY, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `10px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(Math.ceil(p.shieldT), timerX, timerY + 3);
    timerX -= 16 * s;
  }

  // Anchor-approach prompt
  const nearPost = race.state === 'race' && race.messageT <= 0 && (p.tether ||
    race.track.posts.some(post => Math.hypot(p.x - post.x, p.y - post.y) < (p.magnetT > 0 ? 540 : 310)));
  if (nearPost) {
    const promptText = p.tether ? 'RELEASE TO SLINGSHOT!' : 'HOLD SPACE / MOUSE — ANCHOR!';
    const promptCol = p.tether ? '#e8b34b' : '#fff';
    ctx.save();
    ctx.font = `bold 18px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = promptCol;
    ctx.fillText(promptText, 640 * s, 618 * s);
    ctx.restore();
  }
}

// Title screen overlay
export function drawTitle(ctx, race, W, H, time) {
  const s = SC(W);
  ctx.save();

  // Dark gradient overlay
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(8,38,52,0.78)');
  grad.addColorStop(1, 'rgba(4,20,28,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Decorative rope arc above title
  ctx.beginPath();
  ctx.moveTo(200 * s, 100 * s);
  ctx.quadraticCurveTo(640 * s, 300 * s, 1080 * s, 100 * s);
  ctx.strokeStyle = 'rgba(232, 179, 75, 0.3)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Anchor glyph
  ctx.beginPath();
  ctx.arc(640 * s, 300 * s, 26 * s, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8b34b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640 * s, 274 * s);
  ctx.lineTo(640 * s, 326 * s);
  ctx.moveTo(624 * s, 314 * s);
  ctx.lineTo(656 * s, 314 * s);
  ctx.stroke();

  // Title text
  ctx.font = `bold 92px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 8;
  ctx.fillText('ANCHORLINE', 640 * s, 120 * s);
  ctx.font = `30px system-ui, sans-serif`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Swing the Hairpin, Slingshot the Straight', 640 * s, 210 * s);
  ctx.font = `bold 26px system-ui, sans-serif`;
  ctx.fillStyle = '#e8b34b';
  ctx.fillText('1,152 Tethered Grand Prix', 640 * s, 260 * s);

  // Variant card
  const vcY = 340 * s;
  ctx.beginPath();
  ctx.roundRect(320 * s, vcY, 640 * s, 100 * s, 12);
  ctx.fillStyle = 'rgba(10, 40, 50, 0.85)';
  ctx.fill();
  ctx.font = `18px system-ui, sans-serif`;
  ctx.fillStyle = '#fff';
  ctx.fillText(`VARIANT: ${race.track.layoutName} · ${race.track.anchorName} · ${race.track.itemName} · ${race.track.surfaceName}`, 640 * s, vcY + 30 * s);
  ctx.font = `bold 16px system-ui, sans-serif`;
  ctx.fillStyle = '#e8b34b';
  ctx.fillText('8 TRACKS x 6 ANCHOR x 8 ITEMS x 3 SURFACES = 1,152', 640 * s, vcY + 65 * s);

  // Controls — left column
  ctx.font = `19px system-ui, sans-serif`;
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / ARROWS — Drive & Steer', 200 * s, 500 * s);
  ctx.fillText('SPACE / MOUSE — Anchor Tether', 200 * s, 530 * s);
  ctx.fillText('SHIFT — Drift & Charge Boost', 200 * s, 560 * s);
  ctx.fillText('E / F — Use Item', 200 * s, 590 * s);

  // Controls — right column
  ctx.textAlign = 'right';
  ctx.fillText('ENTER — Start Race', 1080 * s, 500 * s);
  ctx.fillText('R — New Variant', 1080 * s, 530 * s);
  ctx.fillText('P — Pause', 1080 * s, 560 * s);

  // Pulsing "START" prompt
  const pulse = 0.7 + Math.sin(time * 4) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.font = `bold 28px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText('ENTER — START RACE', 640 * s, 660 * s);
  ctx.globalAlpha = 1;
  ctx.restore();
}

// Countdown sequence (3 red lights → GO)
export function drawCountdown(ctx, race, W, H) {
  const s = SC(W);
  ctx.save();

  // Gantry structure
  const gy = 140 * s;
  ctx.beginPath();
  ctx.moveTo(440 * s, gy);
  ctx.lineTo(840 * s, gy);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(460 * s, gy);
  ctx.lineTo(460 * s, gy + 40 * s);
  ctx.moveTo(640 * s, gy);
  ctx.lineTo(640 * s, gy + 40 * s);
  ctx.moveTo(820 * s, gy);
  ctx.lineTo(820 * s, gy + 40 * s);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Countdown timer drives which red lights are lit
  const t = race.countdownT;
  const litReds = t > 2 ? 1 : t > 1 ? 2 : 3;

  // Light bar background
  ctx.beginPath();
  ctx.roundRect(520 * s, 104 * s, 240 * s, 64 * s, 14);
  ctx.fillStyle = 'rgba(10, 40, 50, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 179, 75, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let i = 0; i < 3; i++) {
    const cx = (580 + i * 60) * s;
    const cy = 136 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, 19 * s, 0, Math.PI * 2);
    const on = t <= 0 ? true : i < litReds;
    ctx.fillStyle = on ? (t <= 0 ? '#22c55e' : '#ef4444') : '#1e293b';
    if (on) {
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 14;
    }
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Large centre text
  ctx.font = `bold 96px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  if (t <= 0) {
    ctx.fillStyle = '#22c55e';
    ctx.fillText('GO!', 640 * s, 300 * s);
  } else {
    ctx.fillStyle = '#fff';
    ctx.fillText(String(Math.ceil(t)), 640 * s, 300 * s);
  }
  ctx.restore();
}

// Grand Prix results panel
export function drawResults(ctx, race, W, H) {
  const s = SC(W);
  ctx.save();
  ctx.fillStyle = 'rgba(5, 20, 28, 0.9)';
  ctx.fillRect(0, 0, W, H);

  const panelW = 560 * s;
  const panelX = (1280 - panelW) / 2;
  const panelY = 100 * s;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, 480 * s, 16);
  ctx.fillStyle = 'rgba(10, 40, 50, 0.95)';
  ctx.fill();
  ctx.strokeStyle = '#e8b34b';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = `bold 32px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText('GRAND PRIX RESULTS', 640 * s, panelY + 40 * s);

  const results = race.results || [];
  const startY = panelY + 90 * s;
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const rowY = startY + i * 48 * s;
    const isPlayer = r.isPlayer;

    if (isPlayer) {
      ctx.fillStyle = 'rgba(232, 179, 75, 0.15)';
      ctx.fillRect(panelX + 10 * s, rowY, panelW - 20 * s, 40 * s);
    }

    ctx.font = `bold 20px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(`#${i + 1}`, panelX + 20 * s, rowY + 20 * s);

    ctx.beginPath();
    ctx.arc(panelX + 60 * s, rowY + 20 * s, 8 * s, 0, Math.PI * 2);
    ctx.fillStyle = r.color;
    ctx.fill();

    ctx.fillStyle = isPlayer ? '#e8b34b' : '#cbd5e1';
    ctx.fillText(r.name, panelX + 80 * s, rowY + 20 * s);

    ctx.textAlign = 'right';
    const timeStr = r.finished ? formatTime(r.finishTime) : 'DNF';
    ctx.fillText(timeStr, panelX + panelW - 20 * s, rowY + 20 * s);
  }

  // Footer controls
  ctx.textAlign = 'center';
  ctx.font = `18px system-ui, sans-serif`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('ENTER — Race Again  ·  R — New Variant', 640 * s, panelY + 440 * s);
  ctx.restore();
}
