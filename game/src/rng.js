// A tiny deterministic random source: a mulberry32 generator seeded from a
// number, so the same seed always builds the same Ember Reach. The game takes
// ?seed= from the URL; the screenshot scenes pin seed 7.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from the generator. */
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One element of an array, picked by the generator. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
