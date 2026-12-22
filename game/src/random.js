export function mulberry32(a) {
  return function () {
    a |= 0;
    a = a + 0x6d2b79f5 | 0;
    const t = Math.imul(a ^ (a >>> 15), 1 | a);
    const u = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((u ^ (u >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
