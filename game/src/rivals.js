// Neon Nomads — the rival wanderers.
// One clear job: three rivals who roam between landmarks, drift toward the player
// when close, and challenge them to a skill duel on contact.

import { DUEL_RANGE } from './config.js';
import { distance } from './random.js';

export function createRivals(world) {
  return world.rivals.map((def) => ({
    id: def.id,
    name: def.name,
    color: def.color,
    taunt: def.taunt,
    x: def.x,
    y: def.y,
    homeX: def.homeX,
    homeY: def.homeY,
    // A rival wanders a slow loop around its home landmark.
    wanderAngle: Math.atan2(def.y - def.homeY, def.x - def.homeX),
    wanderRadius: 170,
    speed: 55,
    state: 'wander', // wander | chase | flee | cooldown
    stateTime: 0,
    targetX: def.x,
    targetY: def.y,
  }));
}

/**
 * Move every rival for one frame. Returns the rival that just touched the player
 * (starting a duel), or null. Rivals never enter a landmark's solid core.
 */
export function updateRivals(rivals, player, dt, world) {
  let challenger = null;
  for (const rival of rivals) {
    rival.stateTime += dt;
    const distToPlayer = distance(rival.x, rival.y, player.x, player.y);

    if (rival.state === 'cooldown') {
      if (rival.stateTime > 6) { rival.state = 'wander'; rival.stateTime = 0; }
    } else if (rival.state === 'flee') {
      // Run from the player for a while after losing a duel, then go home.
      const away = Math.atan2(rival.y - player.y, rival.x - player.x);
      rival.x += Math.cos(away) * 190 * dt;
      rival.y += Math.sin(away) * 190 * dt;
      if (rival.stateTime > 3.5) { rival.state = 'wander'; rival.stateTime = 0; }
    } else if (distToPlayer < 300 && rival.state !== 'chase') {
      rival.state = 'chase';
      rival.stateTime = 0;
    } else if (rival.state === 'chase' && distToPlayer > 420) {
      rival.state = 'wander';
      rival.stateTime = 0;
    }

    if (rival.state === 'wander') {
      // Drift along a slow orbit around the home landmark, retargeting sometimes.
      rival.wanderAngle += dt * 0.25;
      rival.targetX = rival.homeX + Math.cos(rival.wanderAngle) * rival.wanderRadius;
      rival.targetY = rival.homeY + Math.sin(rival.wanderAngle) * rival.wanderRadius;
      stepToward(rival, rival.targetX, rival.targetY, rival.speed * 0.7, dt);
    } else if (rival.state === 'chase') {
      stepToward(rival, player.x, player.y, rival.speed * 2.1, dt);
      if (distToPlayer < DUEL_RANGE) challenger = rival;
    }

    // Keep rivals inside the world and out of landmark cores.
    rival.x = Math.max(30, Math.min(world.size - 30, rival.x));
    rival.y = Math.max(30, Math.min(world.size - 30, rival.y));
    for (const lm of world.landmarks) {
      const d = distance(rival.x, rival.y, lm.x, lm.y);
      const min = lm.radius * 0.55 + 14;
      if (d < min && d > 0.01) {
        rival.x += ((rival.x - lm.x) / d) * (min - d);
        rival.y += ((rival.y - lm.y) / d) * (min - d);
      }
    }
  }
  return challenger;
}

/** Send a rival fleeing after it loses a duel. */
export function rivalLosesDuel(rival) {
  rival.state = 'flee';
  rival.stateTime = 0;
}

/** Send a rival into cooldown after it wins a duel (it gloats, then wanders off). */
export function rivalWinsDuel(rival) {
  rival.state = 'cooldown';
  rival.stateTime = 0;
}

function stepToward(rival, tx, ty, speed, dt) {
  const d = distance(rival.x, rival.y, tx, ty);
  if (d < 4) return;
  rival.x += ((tx - rival.x) / d) * speed * dt;
  rival.y += ((ty - rival.y) / d) * speed * dt;
}
