// Neon Nomads — deterministic screenshot poses.
// One clear job: when the page opens with ?shot=1, ?shot=2 or ?shot=3, put the
// game into a fixed, good-looking scene so screenshots are reproducible.
// ?shot=1 — exploring by the Neon Spire on the hoverbike, relics in view.
// ?shot=2 — a duel in progress against Vex at the Rust Bazaar.
// ?shot=3 — the victory screen, all seven relics claimed.

import { RELIC_TOTAL } from './config.js';

/** Read the ?shot= number from the URL, or 0 when there is none. */
export function shotFromURL() {
  const value = Number(new URLSearchParams(window.location.search).get('shot'));
  return value === 1 || value === 2 || value === 3 ? value : 0;
}

/** Place the game into the requested screenshot scene. Called after the world is built. */
export function applyShot(game, shot) {
  const { player, world, rivals } = game;
  if (shot === 1) {
    // By the Spire: bike mounted, two relics claimed, scrap in hand, a rival ahead.
    player.x = 1560;
    player.y = 880;
    player.vx = 120;
    player.vy = -40;
    player.facing = -0.6;
    player.mounted = true;
    player.relics = 2;
    player.scrap = 5;
    player.score = 480;
    world.landmarks.find((lm) => lm.id === 'spire').visited = true;
    player.landmarksVisited = 1;
    world.relics[0].taken = true;
    world.relics[1].taken = true;
    const rival = rivals.find((r) => r.id === 'kite');
    rival.x = 1420;
    rival.y = 700;
    rival.state = 'wander';
    game.elapsed = 192; // 03:12 on the clock
  } else if (shot === 2) {
    // Mid-duel at the Bazaar: Vex has challenged the player, marker mid-bar.
    player.x = 2430;
    player.y = 2620;
    player.facing = Math.PI / 2;
    player.relics = 3;
    player.scrap = 8;
    player.score = 940;
    player.health = 82;
    world.landmarks.find((lm) => lm.id === 'bazaar').visited = true;
    world.landmarks.find((lm) => lm.id === 'spire').visited = true;
    player.landmarksVisited = 2;
    world.relics[0].taken = true;
    world.relics[1].taken = true;
    world.relics[2].taken = true;
    const rival = rivals.find((r) => r.id === 'vex');
    rival.x = 2470;
    rival.y = 2580;
    game.elapsed = 431; // 07:11
    game.startDuel(rival, 0.42); // marker starts inside the zone's neighbourhood
  } else if (shot === 3) {
    // Victory: every relic claimed, standing at the Oasis with the end screen up.
    player.x = 880;
    player.y = 2520;
    player.facing = -Math.PI / 2;
    player.relics = RELIC_TOTAL;
    player.scrap = 11;
    player.score = 2140;
    player.duelsWon = 2;
    player.health = 64;
    for (const relic of world.relics) relic.taken = true;
    for (const lm of world.landmarks) lm.visited = true;
    player.landmarksVisited = RELIC_TOTAL;
    game.elapsed = 738; // 12:18
    game.endGame(true);
  }
}
