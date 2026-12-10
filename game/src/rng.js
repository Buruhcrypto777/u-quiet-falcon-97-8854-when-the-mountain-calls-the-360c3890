// Seeded RNG for When the Mountain Calls: one mulberry32 stream per run, so a
// seed always builds the same pass, the same quest and the same encounters.
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, n). */
export function rollInt(rng, n) {
  return Math.floor(rng() * n);
}

/** Pick one element of an array. */
export function rollPick(rng, list) {
  return list[rollInt(rng, list.length)];
}

/** Fisher-Yates shuffle that returns a new array, driven by the seeded stream. */
export function rollShuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rollInt(rng, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** True with probability p (0..1). */
export function rollChance(rng, p) {
  return rng() < p;
}

/** Integer in [min, max] inclusive. */
export function rollRange(rng, min, max) {
  return min + rollInt(rng, max - min + 1);
}
