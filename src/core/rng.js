// Seeded deterministic PRNG (mulberry32). Same seed => identical sequence,
// which makes scripted demo battles reproducible for GIF recording.

export function makeRng(seed = 1) {
  let a = seed >>> 0;
  function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    float: next,                       // [0,1)
    chance: (p) => next() < p,         // boolean with probability p
    range: (lo, hi) => lo + next() * (hi - lo)
  };
}
