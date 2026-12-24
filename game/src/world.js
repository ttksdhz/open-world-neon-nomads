// Neon Nomads — procedural world generation.
// One clear job: build the whole desert from the fixed seed — landmarks, relics,
// scrap, hoverbike pads, dunes and decorations — so every run plays the same map.

import {
  WORLD_SIZE, WORLD_SEED, LANDMARK_DEFS, RIVAL_DEFS, RELIC_TOTAL,
  SCRAP_TOTAL, BIKE_PAD_TOTAL, PLAYER_SPAWN,
} from './config.js';
import { makeRandom, distance } from './random.js';

/** The glowing route: the order the landmarks are visited, as a closed loop. */
export function buildRoute(landmarks) {
  return landmarks.map((lm) => ({ x: lm.x, y: lm.y }));
}

/**
 * Generate the desert. Returns everything the renderer and the game logic need:
 * landmarks (with their relic), relics, scrap piles, bike pads, rivals' homes,
 * dune blobs for the terrain, and small decorations (crystals, rocks, glow-cacti).
 */
export function generateWorld() {
  const rng = makeRandom(WORLD_SEED);
  const landmarks = LANDMARK_DEFS.map((def) => ({ ...def, visited: false }));

  // One relic sleeps near each landmark, offset so it is never inside the landmark itself.
  const relics = landmarks.slice(0, RELIC_TOTAL).map((lm, i) => {
    const angle = rng.angle();
    const dist = lm.radius + 90 + rng.range(0, 120);
    return {
      id: `relic-${i + 1}`,
      name: `${lm.name} Relic`,
      landmarkId: lm.id,
      x: clampToWorld(lm.x + Math.cos(angle) * dist),
      y: clampToWorld(lm.y + Math.sin(angle) * dist),
      taken: false,
      bob: rng.range(0, Math.PI * 2),
    };
  });

  // Scrap piles: scattered, but never inside a landmark and never on the spawn.
  const scrap = [];
  let guard = 0;
  while (scrap.length < SCRAP_TOTAL && guard < 400) {
    guard++;
    const x = rng.range(180, WORLD_SIZE - 180);
    const y = rng.range(180, WORLD_SIZE - 180);
    if (distance(x, y, PLAYER_SPAWN.x, PLAYER_SPAWN.y) < 220) continue;
    if (landmarks.some((lm) => distance(x, y, lm.x, lm.y) < lm.radius + 60)) continue;
    if (scrap.some((s) => distance(x, y, s.x, s.y) < 160)) continue;
    scrap.push({ id: `scrap-${scrap.length + 1}`, x, y, taken: false, spin: rng.range(0, Math.PI * 2) });
  }

  // Hoverbike pads: one near the spawn, one at the Bazaar, one at the Oasis.
  const padSpots = [
    { x: PLAYER_SPAWN.x + 130, y: PLAYER_SPAWN.y - 60 },
    { x: 2430, y: 2620 },
    { x: 1080, y: 2560 },
  ];
  const bikePads = padSpots.slice(0, BIKE_PAD_TOTAL).map((spot, i) => ({
    id: `pad-${i + 1}`, x: spot.x, y: spot.y, radius: 54,
  }));

  // Rivals start at their home landmark.
  const rivals = RIVAL_DEFS.map((def) => {
    const home = landmarks.find((lm) => lm.id === def.home);
    return { ...def, x: home.x + 120, y: home.y + 80, homeX: home.x, homeY: home.y };
  });

  // Soft dune blobs for terrain shading: large, faint, deterministic.
  const dunes = [];
  for (let i = 0; i < 90; i++) {
    dunes.push({
      x: rng.range(0, WORLD_SIZE),
      y: rng.range(0, WORLD_SIZE),
      rx: rng.range(120, 420),
      ry: rng.range(50, 160),
      light: rng.next() > 0.5,
    });
  }

  // Decorations: glow crystals, rocks and neon cacti, kept clear of landmarks and the route.
  const decorations = [];
  const decoColors = ['#39e6ff', '#ff3df0', '#2affc4', '#b78cff', '#ffb347'];
  for (let i = 0; i < 170; i++) {
    const x = rng.range(60, WORLD_SIZE - 60);
    const y = rng.range(60, WORLD_SIZE - 60);
    if (landmarks.some((lm) => distance(x, y, lm.x, lm.y) < lm.radius + 40)) continue;
    if (distance(x, y, PLAYER_SPAWN.x, PLAYER_SPAWN.y) < 140) continue;
    const kind = rng.pick(['crystal', 'crystal', 'rock', 'cactus']);
    decorations.push({
      kind, x, y,
      size: kind === 'rock' ? rng.range(8, 22) : rng.range(10, 26),
      color: rng.pick(decoColors),
      phase: rng.range(0, Math.PI * 2),
    });
  }

  return {
    size: WORLD_SIZE,
    landmarks,
    route: buildRoute(landmarks),
    relics,
    scrap,
    bikePads,
    rivals,
    dunes,
    decorations,
    spawn: { ...PLAYER_SPAWN },
  };
}

function clampToWorld(value) {
  return Math.max(90, Math.min(WORLD_SIZE - 90, value));
}
