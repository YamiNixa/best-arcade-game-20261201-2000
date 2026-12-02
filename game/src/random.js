// Ember Harvest — a tiny seeded RNG (mulberry32) so the screenshot
// staging and the self-test can replay the exact same sky every time.
// Gameplay itself runs off one unseeded instance for a fresh sky per run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll a value in [min, max) from a supplied random function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array with a supplied random function.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// A fair coin with probability p, from a supplied random function.
export function chance(rng, p) {
  return rng() < p;
}

// Integer in [min, max] inclusive, from a supplied random function.
export function intIn(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
