// Neon Nomads — the game itself: loop, input, states and duels.
// One clear job: wire the world, the player, the rivals, the renderer and the HUD
// together into a playable game with a start, a win, a loss and a restart.

import { generateWorld } from './world.js';
import { createPlayer, resetPlayer, updatePlayer, toggleBike, craftGadget } from './player.js';
import { createRivals, updateRivals, rivalLosesDuel, rivalWinsDuel } from './rivals.js';
import {
  fitCanvas, cameraFor, drawWorld, drawMinimap, drawBigMap,
} from './render.js';
import {
  createUI, updateHUD, showToast, showStart, hideStart, showEnd, hideEnd,
  showDuel, updateDuelBar, hideDuel, showBigMap, hideBigMap, isBigMapOpen,
} from './ui.js';
import { shotFromURL, applyShot } from './shots.js';
import { RELIC_TOTAL, DUEL_LOSS_DAMAGE, SCORE } from './config.js';
import { clamp } from './random.js';

// Surface any script error on the page itself, so a headless check can see it.
window.addEventListener('error', (event) => {
  document.documentElement.setAttribute('data-game-error', String(event.message || 'unknown error'));
});

const canvas = document.getElementById('game');
const minimapCanvas = document.getElementById('minimap');
const bigmapCanvas = document.getElementById('bigmap-canvas');

class NeonNomads {
  constructor() {
    this.world = generateWorld();
    this.player = createPlayer(this.world.spawn);
    this.rivals = createRivals(this.world);
    this.state = 'menu'; // menu | playing | duel | won | lost
    this.elapsed = 0;
    this.time = 0;
    this.keys = new Set();
    this.nearPad = null;
    this.duelRival = null;
    this.duelMarker = 0;
    this.duelDirection = 1;
    this.duelZoneStart = 0.35;
    this.duelZoneWidth = 0.2;
    this.duelCooldown = 0;
    this.ui = createUI({
      onStart: () => this.startGame(),
      onRestart: () => this.restart(),
      onCraft: (kind) => this.tryCraft(kind),
      onDuelStop: () => this.stopDuelMarker(),
      onCloseMap: () => hideBigMap(this.ui),
    });
    this.bindInput();
    showStart(this.ui);
    updateHUD(this.ui, this.player, 0);
    this.lastFrame = performance.now();
    requestAnimationFrame((now) => this.frame(now));

    // Deterministic screenshot poses: ?shot=1, 2 or 3.
    const shot = shotFromURL();
    if (shot > 0) {
      this.state = 'playing';
      hideStart(this.ui);
      applyShot(this, shot);
      updateHUD(this.ui, this.player, this.elapsed);
    }
  }

  bindInput() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.keys.add(event.key.toLowerCase());
      if (event.key === ' ') {
        if (this.state === 'duel') this.stopDuelMarker();
        else if (this.state === 'menu') this.startGame();
      }
      if (event.key.toLowerCase() === 'e' && this.state === 'playing') this.tryToggleBike();
      if (event.key.toLowerCase() === 'm' && (this.state === 'playing' || isBigMapOpen(this.ui))) {
        this.toggleMap();
      }
      if (event.key === '1' && this.state === 'playing') this.tryCraft('pulse');
      if (event.key === '2' && this.state === 'playing') this.tryCraft('shield');
      if (event.key === '3' && this.state === 'playing') this.tryCraft('boost');
      if (event.key === 'Enter' && (this.state === 'won' || this.state === 'lost')) this.restart();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('resize', () => {
      fitCanvas(canvas);
    });
    // Touch: drag on the canvas steers the nomad toward the finger.
    let touchId = null;
    canvas.addEventListener('touchstart', (event) => {
      const touch = event.changedTouches[0];
      touchId = touch.identifier;
      this.touchPoint = { x: touch.clientX, y: touch.clientY };
      event.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', (event) => {
      for (const touch of event.changedTouches) {
        if (touch.identifier === touchId) {
          this.touchPoint = { x: touch.clientX, y: touch.clientY };
        }
      }
      event.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchend', (event) => {
      for (const touch of event.changedTouches) {
        if (touch.identifier === touchId) { touchId = null; this.touchPoint = null; }
      }
    });
    fitCanvas(canvas);
  }

  startGame() {
    if (this.state !== 'menu') return;
    this.state = 'playing';
    hideStart(this.ui);
    showToast(this.ui, 'Find the 7 relics — follow the glowing route to the Neon Spire!', 4);
  }

  restart() {
    this.world = generateWorld();
    this.rivals = createRivals(this.world);
    resetPlayer(this.player, this.world.spawn);
    this.state = 'playing';
    this.elapsed = 0;
    this.duelRival = null;
    this.duelCooldown = 0;
    hideEnd(this.ui);
    hideDuel(this.ui);
    hideStart(this.ui);
    updateHUD(this.ui, this.player, 0);
    showToast(this.ui, 'A fresh desert, a fresh chance. The relics are waiting.', 3);
  }

  endGame(won) {
    this.state = won ? 'won' : 'lost';
    hideDuel(this.ui);
    showEnd(this.ui, won, this.player, this.elapsed);
  }

  tryToggleBike() {
    if (toggleBike(this.player, this.nearPad)) {
      showToast(this.ui, this.player.mounted ? 'Hoverbike engaged — hold on!' : 'On foot again. The desert is quieter this way.');
    } else {
      showToast(this.ui, 'No hoverbike pad nearby — look for the green rings.', 2.5);
    }
  }

  tryCraft(kind) {
    if (this.state !== 'playing') return;
    const result = craftGadget(this.player, kind);
    showToast(this.ui, result.message, result.ok ? 2.5 : 3);
    updateHUD(this.ui, this.player, this.elapsed);
  }

  toggleMap() {
    if (isBigMapOpen(this.ui)) {
      hideBigMap(this.ui);
    } else {
      drawBigMap(bigmapCanvas, this.world, this.player, this.rivals);
      showBigMap(this.ui);
    }
  }

  /** Open a duel against a rival. `markerStart` fixes the marker (screenshots). */
  startDuel(rival, markerStart = null) {
    this.state = 'duel';
    this.duelRival = rival;
    if (markerStart === null) {
      this.duelZoneStart = 0.15 + Math.random() * 0.5;
      this.duelZoneWidth = 0.16 + Math.random() * 0.1;
      this.duelMarker = 0;
    } else {
      this.duelZoneStart = 0.35;
      this.duelZoneWidth = 0.2;
      this.duelMarker = markerStart;
    }
    this.duelDirection = 1;
    showDuel(this.ui, rival);
    updateDuelBar(this.ui, this.duelMarker, this.duelZoneStart, this.duelZoneWidth);
  }

  stopDuelMarker() {
    if (this.state !== 'duel' || !this.duelRival) return;
    const rival = this.duelRival;
    const inZone = this.duelMarker >= this.duelZoneStart
      && this.duelMarker <= this.duelZoneStart + this.duelZoneWidth;
    hideDuel(this.ui);
    this.duelRival = null;
    this.duelCooldown = 2;
    if (inZone) {
      rivalLosesDuel(rival);
      this.player.duelsWon++;
      this.player.score += SCORE.duelWin;
      this.player.scrap += 2;
      showToast(this.ui, `You out-dueled ${rival.name}! +${SCORE.duelWin} score, +2 scrap.`);
      this.state = 'playing';
    } else if (this.player.shield) {
      this.player.shield = false;
      rivalWinsDuel(rival);
      showToast(this.ui, `Your shield ate ${rival.name}'s blow!`);
      this.state = 'playing';
    } else {
      rivalWinsDuel(rival);
      this.player.health -= DUEL_LOSS_DAMAGE;
      if (this.player.scrap > 0) this.player.scrap--;
      showToast(this.ui, `${rival.name} wins the duel — you lose ${DUEL_LOSS_DAMAGE} integrity.`);
      this.state = 'playing';
      if (this.player.health <= 0) {
        this.player.health = 0;
        this.endGame(false);
      }
    }
    updateHUD(this.ui, this.player, this.elapsed);
  }

  /** Keyboard + touch steering as a -1..1 vector. */
  readInput() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (this.touchPoint && this.state === 'playing') {
      const rect = canvas.getBoundingClientRect();
      const dx = this.touchPoint.x - (rect.left + rect.width / 2);
      const dy = this.touchPoint.y - (rect.top + rect.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > 24) {
        x = dx / len;
        y = dy / len;
      }
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  frame(now) {
    const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
    this.lastFrame = now;
    this.time += dt;

    if (this.state === 'playing') {
      this.elapsed += dt;
      if (this.duelCooldown > 0) this.duelCooldown -= dt;
      const events = updatePlayer(this.player, this.readInput(), dt, this.world);
      this.nearPad = null;
      for (const event of events) {
        if (event.type === 'bike-pad') this.nearPad = event.pad;
        if (event.type === 'landmark') showToast(this.ui, `${event.name} — ${event.blurb}`, 4);
        if (event.type === 'relic') {
          showToast(this.ui, `✦ Relic claimed! ${event.count} of ${event.total} — ${event.name}`, 3.5);
          if (event.count >= RELIC_TOTAL) {
            updateHUD(this.ui, this.player, this.elapsed);
            this.endGame(true);
          }
        }
      }
      if (this.state === 'playing' && this.duelCooldown <= 0) {
        const challenger = updateRivals(this.rivals, this.player, dt, this.world);
        if (challenger) this.startDuel(challenger);
      } else {
        updateRivals(this.rivals, this.player, dt, this.world);
      }
    } else if (this.state === 'duel') {
      // The marker sweeps the bar; speed grows slightly as the duel goes on.
      this.duelMarker += this.duelDirection * dt * 1.15;
      if (this.duelMarker >= 1) { this.duelMarker = 1; this.duelDirection = -1; }
      if (this.duelMarker <= 0) { this.duelMarker = 0; this.duelDirection = 1; }
      updateDuelBar(this.ui, this.duelMarker, this.duelZoneStart, this.duelZoneWidth);
    }

    // Render every frame, in every state — the menu shows the desert behind it.
    const { ctx, w, h } = fitCanvas(canvas);
    const viewW = w / (Math.min(window.devicePixelRatio || 1, 2));
    const viewH = h / (Math.min(window.devicePixelRatio || 1, 2));
    ctx.setTransform(Math.min(window.devicePixelRatio || 1, 2), 0, 0, Math.min(window.devicePixelRatio || 1, 2), 0, 0);
    const cam = cameraFor(this.player, viewW, viewH);
    drawWorld(ctx, { cam, w: viewW, h: viewH }, this.world, this.player, this.rivals, this.time);
    // The minimap and status panels stay live in every state — the menu and the
    // end screens show the desert behind them, and a blank minimap would look broken.
    drawMinimap(minimapCanvas, this.world, this.player, this.rivals);
    updateHUD(this.ui, this.player, this.elapsed);
    requestAnimationFrame((next) => this.frame(next));
  }
}

const game = new NeonNomads();
// Exposed for headless play-testing and for the screenshot poses.
window.__neonNomads = game;
export default game;
