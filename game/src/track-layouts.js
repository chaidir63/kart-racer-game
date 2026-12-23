export const TRACK_LAYOUTS = [
  { name: "Harbour Hairpin", points: [{x:420,y:520},{x:1050,y:330},{x:1750,y:360},{x:2180,y:560},{x:2280,y:820},{x:1980,y:980},{x:2140,y:1220},{x:1500,y:1360},{x:780,y:1280},{x:430,y:980},{x:300,y:720}] },
  { name: "S-Curve Loop", points: [{x:380,y:420},{x:950,y:300},{x:1550,y:340},{x:2050,y:520},{x:1900,y:820},{x:1450,y:760},{x:1250,y:1050},{x:1600,y:1320},{x:900,y:1400},{x:450,y:1150},{x:320,y:760}] },
  { name: "Kidney Bay", points: [{x:520,y:460},{x:1200,y:300},{x:1900,y:420},{x:2280,y:760},{x:2100,y:1120},{x:1550,y:1180},{x:1250,y:980},{x:900,y:1240},{x:520,y:1050},{x:400,y:700}] },
  { name: "Triangle Reach", points: [{x:620,y:340},{x:1750,y:300},{x:2320,y:880},{x:1850,y:1360},{x:680,y:1400},{x:340,y:920}] },
  { name: "Tight Straights", points: [{x:450,y:480},{x:1150,y:360},{x:1950,y:380},{x:2280,y:620},{x:2050,y:900},{x:2280,y:1150},{x:1600,y:1340},{x:760,y:1300},{x:400,y:920}] },
  { name: "Wavy Coast", points: [{x:380,y:480},{x:800,y:300},{x:1250,y:460},{x:1700,y:300},{x:2200,y:560},{x:2080,y:950},{x:2250,y:1220},{x:1550,y:1380},{x:950,y:1240},{x:520,y:1360},{x:340,y:850}] },
  { name: "Double Hairpin", points: [{x:450,y:500},{x:1000,y:320},{x:1500,y:440},{x:1900,y:320},{x:2250,y:600},{x:2000,y:880},{x:2250,y:1180},{x:1600,y:1360},{x:900,y:1240},{x:550,y:1360},{x:360,y:900}] },
  { name: "Anchorhook Bend", points: [{x:400,y:450},{x:1100,y:340},{x:1850,y:380},{x:2280,y:650},{x:2100,y:950},{x:1750,y:900},{x:1850,y:1250},{x:1100,y:1380},{x:480,y:1180},{x:330,y:760}] }
];

export const ANCHOR_PATTERNS = [
  { name: "Apex Guard", postCount: 6, inset: 60, skipEvery: 1 },
  { name: "Compact Ring", postCount: 6, inset: 45, skipEvery: 1 },
  { name: "Wide Swing", postCount: 5, inset: 85, skipEvery: 1 },
  { name: "Sparse Buoys", postCount: 5, inset: 70, skipEvery: 2 },
  { name: "Dense Rigging", postCount: 7, inset: 50, skipEvery: 1 },
  { name: "Far Post", postCount: 6, inset: 95, skipEvery: 1 }
];

export const ITEM_PATTERNS = [
  { name: "Harbour Rows", rows: [0.15, 0.35, 0.55, 0.75] },
  { name: "Front Load", rows: [0.10, 0.25, 0.50, 0.70] },
  { name: "Back Load", rows: [0.20, 0.40, 0.65, 0.85] },
  { name: "Even Tide", rows: [0.20, 0.40, 0.60, 0.80] },
  { name: "Cluster Reef", rows: [0.12, 0.30, 0.48, 0.66, 0.84] },
  { name: "Sparse Pearls", rows: [0.25, 0.50, 0.75] },
  { name: "Double Row", rows: [0.10, 0.20, 0.30, 0.60] },
  { name: "Mid Channel", rows: [0.30, 0.45, 0.60, 0.75] }
];

export const SURFACES = [
  { name: "Dry Tradewind", grip: 9, offTrackCap: 205, waterCap: 135, sky: "#87CEEB", water: "#0e7c86", waterDeep: "#075263", sand: "#f2d492", asphalt: "#33565e", curbA: "#FFFFFF", curbB: "#DC143C" },
  { name: "Rain Squall", grip: 5, offTrackCap: 185, waterCap: 125, sky: "#696969", water: "#27586b", waterDeep: "#16394a", sand: "#cdb287", asphalt: "#24333c", curbA: "#E0E0E0", curbB: "#B22222" },
  { name: "High Tide", grip: 7.5, offTrackCap: 195, waterCap: 120, sky: "#B0C4DE", water: "#12a3a8", waterDeep: "#0a6e7d", sand: "#eed9a4", asphalt: "#2e5058", curbA: "#F5F5F5", curbB: "#CD5C5C" }
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return {
    x: 0.5 * ((2*p1.x) + (-p0.x+p2.x)*t + (2*p0.x-5*p1.x+4*p2.x-p3.x)*t2 + (-p0.x+3*p1.x-3*p2.x+p3.x)*t3),
    y: 0.5 * ((2*p1.y) + (-p0.y+p2.y)*t + (2*p0.y-5*p1.y+4*p2.y-p3.y)*t2 + (-p0.y+3*p1.y-3*p2.y+p3.y)*t3)
  };
}

function resampleClosed(points, n) {
  const pts = points.slice();
  const len = pts.length;
  // Close the loop by appending first few points
  for (let i = 0; i < 2; i++) pts.push({ x: pts[i].x, y: pts[i].y });
  const segments = len;
  const segLen = 1.0 / segments;
  const raw = [];
  for (let i = 0; i < segments; i++) {
    const p0 = pts[(i - 1 + len) % len];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % len];
    const p3 = pts[(i + 2) % len];
    for (let t = 0; t < 1; t += 0.02) {
      raw.push(catmullRom(p0, p1, p2, p3, t));
    }
  }
  // Arc length parameterization
  const totalLen = [];
  let acc = 0;
  for (let i = 1; i < raw.length; i++) {
    const dx = raw[i].x - raw[i-1].x, dy = raw[i].y - raw[i-1].y;
    acc += Math.sqrt(dx*dx + dy*dy);
    totalLen.push(acc);
  }
  const targetLen = totalLen[totalLen.length-1];
  const samples = [];
  for (let i = 0; i < n; i++) {
    const target = (i / n) * targetLen;
    let lo = 0, hi = totalLen.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (totalLen[mid] < target) lo = mid + 1; else hi = mid;
    }
    if (lo === 0) { samples.push({ x: raw[0].x, y: raw[0].y }); continue; }
    const frac = totalLen[lo] === totalLen[lo-1] ? 0 : (target - totalLen[lo-1]) / (totalLen[lo] - totalLen[lo-1]);
    const a = raw[lo-1], b = raw[lo];
    samples.push({ x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac });
  }
  return samples;
}

function computeTangentsNormalsCurv(samples) {
  const n = samples.length;
  for (let i = 0; i < n; i++) {
    const prev = samples[(i - 1 + n) % n];
    const curr = samples[i];
    const next = samples[(i + 1) % n];
    const dx = next.x - prev.x, dy = next.y - prev.y;
    const len = Math.sqrt(dx*dx + dy*dy) || 1;
    curr.tx = dx / len;
    curr.ty = dy / len;
    curr.nx = -curr.ty;
    curr.ny = curr.tx;
    const ddx = (next.x - 2*curr.x + prev.x);
    const ddy = (next.y - 2*curr.y + prev.y);
    const vlen = Math.sqrt(dx*dx + dy*dy);
    curr.curv = (dx*ddy - dy*ddx) / (vlen*vlen*vlen + 1e-6);
  }
}

function findApexes(samples, minSpacing, postCount, inset) {
  const n = samples.length;
  const peaks = [];
  for (let i = 1; i < n - 1; i++) {
    if (Math.abs(samples[i].curv) > Math.abs(samples[i-1].curv) && Math.abs(samples[i].curv) > Math.abs(samples[i+1].curv) && Math.abs(samples[i].curv) > 0.0003) {
      peaks.push(i);
    }
  }
  // Sort by curvature magnitude descending
  peaks.sort((a, b) => Math.abs(samples[b].curv) - Math.abs(samples[a].curv));
  const posts = [];
  for (const idx of peaks) {
    if (posts.some(q => { const d = Math.abs(q.apexIndex - idx); return Math.min(d, n - d) < minSpacing; })) continue;
    if (posts.length >= postCount) break;
    const s = samples[idx];
    const dir = s.curv > 0 ? 1 : -1;
    posts.push({
      x: s.x + s.nx * dir * inset,
      y: s.y + s.ny * dir * inset,
      r: 17,
      shortcut: false,
      apexIndex: idx
    });
  }
  // Find tightest hairpin for shortcut
  let tightest = -1, maxCurv = 0;
  for (let i = 0; i < n; i++) {
    if (Math.abs(samples[i].curv) > maxCurv) {
      maxCurv = Math.abs(samples[i].curv);
      tightest = i;
    }
  }
  if (tightest >= 0) {
    const s = samples[tightest];
    const dir = s.curv > 0 ? 1 : -1;
    posts.push({
      x: s.x + s.nx * dir * 190,
      y: s.y + s.ny * dir * 190,
      r: 23,
      shortcut: true,
      apexIndex: tightest
    });
  }
  return posts;
}

function buildItems(samples, pattern, trackLength) {
  const rows = [];
  for (const frac of pattern.rows) {
    const idx = Math.floor(frac * samples.length) % samples.length;
    const s = samples[idx];
    const orbs = [];
    for (const off of [-54, -18, 18, 54]) {
      orbs.push({
        x: s.x + s.nx * off,
        y: s.y + s.ny * off,
        taken: false,
        respawn: 0
      });
    }
    rows.push({ sIndex: idx, orbs });
  }
  return rows;
}

export function buildTrack(layoutIdx, anchorIdx, itemIdx, surfaceIdx) {
  const layout = TRACK_LAYOUTS[layoutIdx % 8];
  const anchor = ANCHOR_PATTERNS[anchorIdx % 6];
  const item = ITEM_PATTERNS[itemIdx % 8];
  const surface = SURFACES[surfaceIdx % 3];
  
  const samples = resampleClosed(layout.points, 900);
  computeTangentsNormalsCurv(samples);
  
  let totalLen = 0;
  for (let i = 1; i < samples.length; i++) {
    const dx = samples[i].x - samples[i-1].x, dy = samples[i].y - samples[i-1].y;
    totalLen += Math.sqrt(dx*dx + dy*dy);
  }
  
  // Find startIndex at a straight (low curvature)
  let startIndex = 0, minCurv = Infinity;
  for (let i = 0; i < samples.length; i++) {
    if (Math.abs(samples[i].curv) < minCurv) {
      minCurv = Math.abs(samples[i].curv);
      startIndex = i;
    }
  }
  
  const rotated = samples.slice(startIndex).concat(samples.slice(0, startIndex));
  samples.length = 0; samples.push(...rotated);
  startIndex = 0;
  const posts = findApexes(samples, 70, anchor.postCount, anchor.inset);
  const itemRows = buildItems(samples, item, totalLen);
  
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of samples) {
    if (s.x < minX) minX = s.x;
    if (s.y < minY) minY = s.y;
    if (s.x > maxX) maxX = s.x;
    if (s.y > maxY) maxY = s.y;
  }
  
  return {
    samples,
    length: totalLen,
    halfWidth: 86,
    posts,
    itemRows,
    startIndex,
    layoutName: layout.name,
    anchorName: anchor.name,
    itemName: item.name,
    surfaceName: surface.name,
    bounds: { minX: minX - 200, minY: minY - 200, maxX: maxX + 200, maxY: maxY + 200 },
    surface
  };
}

export function variantFromSeed(seed) {
  const s = seed >>> 0;
  return {
    layout: s % 8,
    anchor: Math.floor(s / 8) % 6,
    item: Math.floor(s / 48) % 8,
    surface: Math.floor(s / 384) % 3
  };
}
