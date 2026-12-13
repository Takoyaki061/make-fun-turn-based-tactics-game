// Small seeded RNG so a battle (and every screenshot) is reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return {
    next() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; },
    int(n) { return Math.floor(this.next() * n); },
    chance(pct) { return this.next() * 100 < pct; },
    pick(arr) { return arr[this.int(arr.length)]; },
  };
}
export function seedFromQuery() {
  const q = new URLSearchParams(location.search);
  const n = parseInt(q.get('seed') || '20261213', 10);
  return Number.isFinite(n) ? n : 20261213;
}
