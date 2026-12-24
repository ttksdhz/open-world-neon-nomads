// Neon Nomads — the player: a nomad on foot or on a hoverbike.
// One clear job: hold the player's state and move it with weight — acceleration,
// friction, bike mounting, pickups and crafting — and nothing else.

import {
  PLAYER_RADIUS, PLAYER_FOOT_SPEED, PLAYER_BIKE_SPEED, PLAYER_ACCEL,
  PLAYER_FRICTION, PLAYER_MAX_HEALTH, PICKUP_RANGE, CRAFT_COST,
  BOOST_DURATION, BOOST_MULTIPLIER, PULSE_DURATION, SCORE, RELIC_TOTAL,
} from './config.js';
import { clamp, distance } from './random.js';

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    radius: PLAYER_RADIUS,
    facing: -Math.PI / 2, // face north, toward the Spire
    health: PLAYER_MAX_HEALTH,
    relics: 0,
    scrap: 0,
    score: 0,
    mounted: false,
    shield: false,
    boostTime: 0,
    pulseTime: 0,
    duelsWon: 0,
    landmarksVisited: 0,
    moving: false,
    trail: [], // recent positions, for the bike's light trail
  };
}

/** Reset a player to a fresh run. */
export function resetPlayer(player, spawn) {
  const fresh = createPlayer(spawn);
  Object.keys(fresh).forEach((key) => { player[key] = fresh[key]; });
}

/**
 * Move the player for one frame. `input` is {x, y} in [-1, 1] from the keys.
 * Returns a list of event names the game loop reacts to (e.g. 'bike-pad-near').
 */
export function updatePlayer(player, input, dt, world) {
  const events = [];
  const speed = player.mounted ? PLAYER_BIKE_SPEED : PLAYER_FOOT_SPEED;
  const boost = player.boostTime > 0 ? BOOST_MULTIPLIER : 1;
  if (player.boostTime > 0) player.boostTime -= dt;
  if (player.pulseTime > 0) player.pulseTime -= dt;

  // Acceleration with friction: movement builds up and eases off, it never snaps.
  player.vx += input.x * PLAYER_ACCEL * dt;
  player.vy += input.y * PLAYER_ACCEL * dt;
  const damp = Math.exp(-PLAYER_FRICTION * dt);
  player.vx *= damp;
  player.vy *= damp;
  const velocity = Math.hypot(player.vx, player.vy);
  const maxSpeed = speed * boost;
  if (velocity > maxSpeed) {
    player.vx = (player.vx / velocity) * maxSpeed;
    player.vy = (player.vy / velocity) * maxSpeed;
  }
  player.x = clamp(player.x + player.vx * dt, player.radius, world.size - player.radius);
  player.y = clamp(player.y + player.vy * dt, player.radius, world.size - player.radius);
  player.moving = velocity > 24;
  if (player.moving) player.facing = Math.atan2(player.vy, player.vx);

  // Landmarks are solid: slide around their glowing edge instead of passing through.
  for (const lm of world.landmarks) {
    const d = distance(player.x, player.y, lm.x, lm.y);
    const min = lm.radius * 0.55 + player.radius;
    if (d < min && d > 0.01) {
      const push = (min - d) / d;
      player.x += (player.x - lm.x) * push;
      player.y += (player.y - lm.y) * push;
    }
  }

  // First visit to a landmark pays a discovery bonus.
  for (const lm of world.landmarks) {
    if (!lm.visited && distance(player.x, player.y, lm.x, lm.y) < lm.radius + 40) {
      lm.visited = true;
      player.landmarksVisited++;
      player.score += SCORE.landmark;
      events.push({ type: 'landmark', name: lm.name, blurb: lm.blurb });
    }
  }

  // Relic pickup.
  for (const relic of world.relics) {
    if (!relic.taken && distance(player.x, player.y, relic.x, relic.y) < PICKUP_RANGE) {
      relic.taken = true;
      player.relics++;
      player.score += SCORE.relic;
      events.push({ type: 'relic', name: relic.name, count: player.relics, total: RELIC_TOTAL });
    }
  }

  // Scrap pickup.
  for (const pile of world.scrap) {
    if (!pile.taken && distance(player.x, player.y, pile.x, pile.y) < PICKUP_RANGE) {
      pile.taken = true;
      player.scrap++;
      player.score += SCORE.scrap;
      events.push({ type: 'scrap', count: player.scrap });
    }
  }

  // Near a bike pad? The game loop offers mounting with E.
  const pad = world.bikePads.find((p) => distance(player.x, player.y, p.x, p.y) < p.radius + 30);
  if (pad) events.push({ type: 'bike-pad', pad });

  // Bike light trail: keep the last few positions while mounted and moving.
  if (player.mounted && player.moving) {
    player.trail.push({ x: player.x, y: player.y, life: 0.5 });
  }
  for (const point of player.trail) point.life -= dt;
  player.trail = player.trail.filter((point) => point.life > 0);

  return events;
}

/** Mount or dismount the hoverbike. Returns true when the state changed. */
export function toggleBike(player, nearPad) {
  if (player.mounted) {
    player.mounted = false;
    return true;
  }
  if (nearPad) {
    player.mounted = true;
    return true;
  }
  return false;
}

/**
 * Craft a gadget from scrap. Returns { ok, message }.
 * pulse: reveal relics on the map. shield: block the next duel loss.
 * boost: a burst of speed. Each costs scrap and adds a little score.
 */
export function craftGadget(player, kind) {
  const cost = CRAFT_COST[kind];
  if (cost === undefined) return { ok: false, message: 'Unknown gadget.' };
  if (player.scrap < cost) {
    return { ok: false, message: `Need ${cost} scrap to craft that — you have ${player.scrap}.` };
  }
  if (kind === 'shield' && player.shield) return { ok: false, message: 'Shield already charged.' };
  if (kind === 'pulse' && player.pulseTime > 0) return { ok: false, message: 'Pulse already running.' };
  player.scrap -= cost;
  player.score += SCORE.craft;
  if (kind === 'pulse') player.pulseTime = PULSE_DURATION;
  if (kind === 'shield') player.shield = true;
  if (kind === 'boost') player.boostTime = BOOST_DURATION;
  const names = { pulse: 'Pulse beacon', shield: 'Shield', boost: 'Boost' };
  return { ok: true, message: `${names[kind]} crafted!` };
}
