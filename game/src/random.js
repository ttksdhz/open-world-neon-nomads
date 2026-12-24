// Neon Nomads — deterministic randomness.
// One clear job: a seeded generator so the desert, the relics and the rivals
// are laid out the same way on every visit, with no Math.random in world code.

/** mulberry32: a small, fast seeded PRNG with a good distribution. */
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

/** A tiny helper bag built on one seeded stream. */
export function makeRandom(seed) {
  const next = mulberry32(seed);
  return {
    next,
    /** Float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** Integer in [min, max] inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** One element of an array. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    /** Angle in radians, 0..2PI. */
    angle() {
      return next() * Math.PI * 2;
    },
  };
}

/** Distance between two points. */
export function distance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Clamp a value into [min, max]. */
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** Smooth ease for pulsing glows: 0..1 across a period. */
export function pulse(time, period = 1.6) {
  return 0.5 + 0.5 * Math.sin((time / period) * Math.PI * 2);
}
