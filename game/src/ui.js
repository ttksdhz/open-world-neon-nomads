// Neon Nomads — HUD and overlays.
// One clear job: everything drawn in the DOM — the status panels, toasts,
// the duel bar, the start/end screens and the big map — and nothing about the world.

import { RELIC_TOTAL, PLAYER_MAX_HEALTH } from './config.js';

const $ = (id) => document.getElementById(id);

export function createUI(handlers) {
  const ui = {
    relics: $('hud-relics'),
    scrap: $('hud-scrap'),
    score: $('hud-score'),
    visited: $('hud-visited'),
    healthBar: $('health-bar'),
    timer: $('timer'),
    toast: $('toast'),
    startScreen: $('start-screen'),
    endScreen: $('end-screen'),
    endTitle: $('end-title'),
    endText: $('end-text'),
    endScore: $('end-score'),
    endTime: $('end-time'),
    endRelics: $('end-relics'),
    endDuels: $('end-duels'),
    duel: $('duel'),
    duelTitle: $('duel-title'),
    duelText: $('duel-text'),
    duelZone: $('duel-zone'),
    duelMarker: $('duel-marker'),
    bigmap: $('bigmap'),
    toastTimer: 0,
  };

  $('btn-start').addEventListener('click', () => handlers.onStart());
  $('btn-restart').addEventListener('click', () => handlers.onRestart());
  $('btn-pulse').addEventListener('click', () => handlers.onCraft('pulse'));
  $('btn-shield').addEventListener('click', () => handlers.onCraft('shield'));
  $('btn-boost').addEventListener('click', () => handlers.onCraft('boost'));
  $('duel-bar-outer').addEventListener('click', () => handlers.onDuelStop());
  $('bigmap').addEventListener('click', () => handlers.onCloseMap());

  return ui;
}

/** Refresh the status panels from the player state. */
export function updateHUD(ui, player, elapsedSeconds) {
  ui.relics.textContent = `◆ RELICS ${player.relics} / ${RELIC_TOTAL}`;
  ui.scrap.textContent = `⚙ SCRAP ${player.scrap}`;
  ui.score.textContent = `SCORE ${player.score}`;
  ui.visited.textContent = `LANDMARKS ${player.landmarksVisited} / ${RELIC_TOTAL}`;
  ui.healthBar.style.width = `${Math.max(0, (player.health / PLAYER_MAX_HEALTH) * 100)}%`;
  ui.timer.textContent = formatTime(elapsedSeconds);
  $('btn-pulse').disabled = player.scrap < 3 || player.pulseTime > 0;
  $('btn-shield').disabled = player.scrap < 4 || player.shield;
  $('btn-boost').disabled = player.scrap < 2;
}

/** A short message that floats at the top and fades. */
export function showToast(ui, message, seconds = 3.2) {
  ui.toast.textContent = message;
  ui.toast.style.opacity = '1';
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => { ui.toast.style.opacity = '0'; }, seconds * 1000);
}

export function showStart(ui) {
  ui.startScreen.classList.remove('hidden');
  ui.endScreen.classList.add('hidden');
}

export function hideStart(ui) {
  ui.startScreen.classList.add('hidden');
}

export function showEnd(ui, won, player, elapsedSeconds) {
  ui.endTitle.textContent = won ? 'WORLD CLAIMED' : 'THE DESERT KEEPS YOU';
  ui.endTitle.className = won ? 'win' : 'lose';
  ui.endText.textContent = won
    ? 'Every relic hums in your pack. The neon desert is yours, Nomad.'
    : 'Your integrity gave out among the dunes. The rivals divide your scrap — wander again?';
  ui.endScore.textContent = String(player.score);
  ui.endTime.textContent = formatTime(elapsedSeconds);
  ui.endRelics.textContent = `${player.relics} / ${RELIC_TOTAL}`;
  ui.endDuels.textContent = String(player.duelsWon);
  ui.endScreen.classList.remove('hidden');
}

export function hideEnd(ui) {
  ui.endScreen.classList.add('hidden');
}

/** Open the duel overlay for a rival; returns the green zone [start, end] as 0..1. */
export function showDuel(ui, rival) {
  ui.duelTitle.textContent = `DUEL — ${rival.name.toUpperCase()}`;
  ui.duelText.textContent = rival.taunt;
  ui.duel.classList.remove('hidden');
  const width = 0.16 + Math.random() * 0.1; // the zone is placed by the game loop, not here
  return width;
}

/** Position the duel marker (0..1 across the bar) and the green zone. */
export function updateDuelBar(ui, markerPos, zoneStart, zoneWidth) {
  ui.duelMarker.style.left = `${markerPos * 100}%`;
  ui.duelZone.style.left = `${zoneStart * 100}%`;
  ui.duelZone.style.width = `${zoneWidth * 100}%`;
}

export function hideDuel(ui) {
  ui.duel.classList.add('hidden');
}

export function showBigMap(ui) {
  ui.bigmap.classList.remove('hidden');
}

export function hideBigMap(ui) {
  ui.bigmap.classList.add('hidden');
}

export function isBigMapOpen(ui) {
  return !ui.bigmap.classList.contains('hidden');
}

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
