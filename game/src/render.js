// Neon Nomads — all canvas drawing.
// One clear job: turn the world state into pictures — the desert, the route,
// the landmarks, the nomad, the rivals, the minimap and the big world map.

import { PALETTE, WORLD_SIZE, RELIC_TOTAL } from './config.js';
import { clamp, pulse } from './random.js';

/** Size the canvas to its window (device pixels) and return its 2D context. */
export function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.floor(canvas.clientWidth * dpr);
  const h = Math.floor(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return { ctx: canvas.getContext('2d'), dpr, w, h };
}

/** Camera: follows the player, clamped so it never shows outside the desert. */
export function cameraFor(player, viewW, viewH) {
  return {
    x: clamp(player.x - viewW / 2, 0, WORLD_SIZE - viewW),
    y: clamp(player.y - viewH / 2, 0, WORLD_SIZE - viewH),
    w: viewW,
    h: viewH,
  };
}

/** Draw the whole game world for one frame. */
export function drawWorld(ctx, view, world, player, rivals, time) {
  const { cam, w, h } = view;
  // Night desert sky.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawDunes(ctx, world, cam);
  drawGrid(ctx, cam);
  drawRoute(ctx, world, time);
  drawBikePads(ctx, world, time);
  drawDecorations(ctx, world, cam, time);
  drawLandmarks(ctx, world, time);
  drawScrap(ctx, world, time);
  drawRelics(ctx, world, time);
  drawRivals(ctx, rivals, time);
  drawPlayer(ctx, player, time);
  ctx.restore();

  // Soft vignette so the edges fall away into the night.
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(5,2,20,0)');
  vg.addColorStop(1, 'rgba(5,2,20,0.5)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

function drawDunes(ctx, world, cam) {
  for (const dune of world.dunes) {
    if (dune.x + dune.rx < cam.x || dune.x - dune.rx > cam.x + cam.w) continue;
    if (dune.y + dune.ry < cam.y || dune.y - dune.ry > cam.y + cam.h) continue;
    ctx.fillStyle = dune.light ? PALETTE.duneLight : PALETTE.duneDark;
    ctx.beginPath();
    ctx.ellipse(dune.x, dune.y, dune.rx, dune.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrid(ctx, cam) {
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  const step = 180;
  ctx.beginPath();
  for (let x = Math.floor(cam.x / step) * step; x < cam.x + cam.w; x += step) {
    ctx.moveTo(x, cam.y);
    ctx.lineTo(x, cam.y + cam.h);
  }
  for (let y = Math.floor(cam.y / step) * step; y < cam.y + cam.h; y += step) {
    ctx.moveTo(cam.x, y);
    ctx.lineTo(cam.x + cam.w, y);
  }
  ctx.stroke();
}

/** The glowing dashed route linking the landmarks, with waypoint dots. */
function drawRoute(ctx, world, time) {
  const pts = world.route;
  ctx.save();
  ctx.strokeStyle = PALETTE.route;
  ctx.globalAlpha = 0.55 + 0.2 * pulse(time, 2.2);
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 16]);
  ctx.lineDashOffset = -time * 14; // the dashes crawl forward, pulling the eye along
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  for (const p of pts) {
    ctx.fillStyle = '#06121f';
    ctx.strokeStyle = PALETTE.route;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawBikePads(ctx, world, time) {
  for (const pad of world.bikePads) {
    const glow = 0.5 + 0.3 * pulse(time, 1.8);
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.strokeStyle = PALETTE.playerBike;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pad.x, pad.y, pad.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pad.x, pad.y, pad.radius - 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = PALETTE.playerBike;
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOVERBIKE', pad.x, pad.y + 4);
    ctx.font = '12px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#bfe6ff';
    ctx.fillText('press E', pad.x, pad.y + 22);
  }
}

function drawDecorations(ctx, world, cam, time) {
  for (const d of world.decorations) {
    if (d.x < cam.x - 40 || d.x > cam.x + cam.w + 40) continue;
    if (d.y < cam.y - 40 || d.y > cam.y + cam.h + 40) continue;
    const glow = 0.45 + 0.35 * pulse(time + d.phase, 2.4);
    if (d.kind === 'rock') {
      ctx.fillStyle = '#3a2b5c';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.size, d.size * 0.62, d.phase, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'crystal') {
      ctx.save();
      ctx.globalAlpha = glow;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - d.size);
      ctx.lineTo(d.x + d.size * 0.45, d.y + d.size * 0.5);
      ctx.lineTo(d.x - d.size * 0.45, d.y + d.size * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Neon cactus: a stem with two arms, glowing at the tips.
      ctx.save();
      ctx.globalAlpha = glow;
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(d.x, d.y + d.size);
      ctx.lineTo(d.x, d.y - d.size);
      ctx.moveTo(d.x, d.y - d.size * 0.2);
      ctx.lineTo(d.x - d.size * 0.55, d.y - d.size * 0.6);
      ctx.moveTo(d.x, d.y - d.size * 0.1);
      ctx.lineTo(d.x + d.size * 0.55, d.y - d.size * 0.5);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawLandmarks(ctx, world, time) {
  for (const lm of world.landmarks) {
    const glow = 0.55 + 0.35 * pulse(time + lm.x * 0.001, 2.6);
    ctx.save();
    // Ground halo.
    const halo = ctx.createRadialGradient(lm.x, lm.y, 10, lm.x, lm.y, lm.radius * 1.15);
    halo.addColorStop(0, lm.color + '44');
    halo.addColorStop(1, lm.color + '00');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lm.x, lm.y, lm.radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
    // Ring.
    ctx.globalAlpha = glow;
    ctx.strokeStyle = lm.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(lm.x, lm.y, lm.radius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawLandmarkShape(ctx, lm, time);
    // Name plate.
    ctx.font = 'bold 17px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = lm.color;
    ctx.shadowBlur = 12;
    ctx.fillText(lm.name.toUpperCase(), lm.x, lm.y - lm.radius * 0.55 - 14);
    ctx.shadowBlur = 0;
    ctx.restore();
  }
}

/** Each landmark gets its own silhouette so the skyline reads at a glance. */
function drawLandmarkShape(ctx, lm, time) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  ctx.fillStyle = lm.color;
  ctx.strokeStyle = lm.color;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  const flicker = 0.75 + 0.25 * pulse(time + lm.y * 0.001, 1.4);
  ctx.globalAlpha = flicker;
  switch (lm.id) {
    case 'spire': // a tall tower with a bright tip
      ctx.beginPath();
      ctx.moveTo(-16, 34);
      ctx.lineTo(-8, -52);
      ctx.lineTo(0, -72);
      ctx.lineTo(8, -52);
      ctx.lineTo(16, 34);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -72, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      break;
    case 'gate': // two arches
      ctx.beginPath();
      ctx.arc(-26, 18, 26, Math.PI, 0);
      ctx.arc(26, 18, 26, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-52, 18);
      ctx.lineTo(-52, 44);
      ctx.moveTo(0, 18);
      ctx.lineTo(0, 44);
      ctx.moveTo(52, 18);
      ctx.lineTo(52, 44);
      ctx.stroke();
      break;
    case 'bazaar': // market stalls: little triangles in a row
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 40 - 22, 30);
        ctx.lineTo(i * 40, -6);
        ctx.lineTo(i * 40 + 22, 30);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'satellite': // a fallen dish
      ctx.beginPath();
      ctx.arc(0, 6, 34, Math.PI * 1.08, Math.PI * 1.92);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(26, -30);
      ctx.stroke();
      break;
    case 'oasis': // a pool with two palms
      ctx.beginPath();
      ctx.ellipse(0, 22, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-30, 20);
      ctx.lineTo(-30, -34);
      ctx.moveTo(30, 20);
      ctx.lineTo(30, -26);
      ctx.stroke();
      break;
    case 'arcade': // ruined hall: broken columns
      for (let i = -1; i <= 1; i++) {
        const h = i === 0 ? 58 : 40;
        ctx.fillRect(i * 34 - 7, 40 - h, 14, h);
      }
      ctx.fillRect(-58, -22, 116, 10);
      break;
    case 'canyon': // a glowing crack
      ctx.beginPath();
      ctx.moveTo(-58, -18);
      ctx.lineTo(-18, 8);
      ctx.lineTo(-44, 34);
      ctx.lineTo(6, 12);
      ctx.lineTo(30, 40);
      ctx.lineTo(58, -8);
      ctx.lineTo(20, -30);
      ctx.lineTo(-6, -6);
      ctx.closePath();
      ctx.fill();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

function drawScrap(ctx, world, time) {
  for (const pile of world.scrap) {
    if (pile.taken) continue;
    const bob = Math.sin(time * 2 + pile.spin) * 3;
    ctx.save();
    ctx.translate(pile.x, pile.y + bob);
    ctx.rotate(pile.spin);
    ctx.fillStyle = '#ffb347';
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 10;
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = '#3a2b5c';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }
}

function drawRelics(ctx, world, time) {
  for (const relic of world.relics) {
    if (relic.taken) continue;
    const bob = Math.sin(time * 1.6 + relic.bob) * 6;
    const glow = 0.7 + 0.3 * pulse(time + relic.bob, 1.5);
    ctx.save();
    ctx.translate(relic.x, relic.y + bob);
    ctx.globalAlpha = glow;
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff7cc';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawRivals(ctx, rivals, time) {
  for (const rival of rivals) {
    const bob = Math.sin(time * 3 + rival.x * 0.01) * 2;
    ctx.save();
    ctx.translate(rival.x, rival.y + bob);
    ctx.shadowColor = rival.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = rival.color;
    // A rival wanderer: hooded triangle with a bright visor slit.
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(14, 12);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-7, -5, 14, 3);
    ctx.restore();
    // Name tag.
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = rival.color;
    ctx.fillText(rival.name.toUpperCase(), rival.x, rival.y - 26);
  }
}

/** The nomad: a bright figure with a scarf, on foot or riding the hoverbike. */
function drawPlayer(ctx, player, time) {
  // Bike light trail.
  for (const point of player.trail) {
    ctx.save();
    ctx.globalAlpha = (point.life / 0.5) * 0.5;
    ctx.fillStyle = PALETTE.playerBike;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.mounted) {
    // Hoverbike: a sleek disc with a glow ring.
    ctx.shadowColor = PALETTE.playerBike;
    ctx.shadowBlur = 20;
    ctx.fillStyle = PALETTE.playerBike;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 11, player.facing, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#06121f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 6, player.facing, 0, Math.PI * 2);
    ctx.fill();
  }
  // The nomad themself.
  const bob = player.moving ? Math.sin(time * 10) * 2 : Math.sin(time * 2) * 1.5;
  ctx.translate(0, bob - (player.mounted ? 10 : 0));
  ctx.rotate(player.facing + Math.PI / 2);
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Scarf, streaming behind.
  ctx.strokeStyle = '#ff3df0';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(6, 16 + Math.sin(time * 8) * 3, -4, 22);
  ctx.stroke();
  // Visor.
  ctx.fillStyle = '#06121f';
  ctx.fillRect(-7, -4, 14, 5);
  ctx.restore();

  // Shield ring when a shield is charged.
  if (player.shield) {
    ctx.save();
    ctx.globalAlpha = 0.6 + 0.3 * pulse(time, 1.2);
    ctx.strokeStyle = '#2affc4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** The minimap: the whole desert, shrunk, with route, landmarks, relics and rivals. */
export function drawMinimap(canvas, world, player, rivals) {
  const ctx = canvas.getContext('2d');
  const s = canvas.width / WORLD_SIZE;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0d0826';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Route.
  ctx.strokeStyle = 'rgba(57,230,255,0.6)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  world.route.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * s, p.y * s) : ctx.lineTo(p.x * s, p.y * s)));
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  // Landmarks.
  for (const lm of world.landmarks) {
    ctx.fillStyle = lm.visited ? lm.color : '#5a4a8a';
    ctx.beginPath();
    ctx.arc(lm.x * s, lm.y * s, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Relics: shown always while the pulse runs, otherwise only the taken ones are dim.
  for (const relic of world.relics) {
    if (relic.taken) continue;
    if (player.pulseTime > 0) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(relic.x * s, relic.y * s, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Bike pads.
  ctx.fillStyle = '#2affc4';
  for (const pad of world.bikePads) {
    ctx.fillRect(pad.x * s - 2, pad.y * s - 2, 4, 4);
  }
  // Rivals.
  ctx.fillStyle = '#ff3df0';
  for (const rival of rivals) {
    ctx.beginPath();
    ctx.arc(rival.x * s, rival.y * s, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The player: a bright dot with a white ring, always on top.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(player.x * s, player.y * s, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#39e6ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x * s, player.y * s, 7, 0, Math.PI * 2);
  ctx.stroke();
}

/** The big world map overlay: the same picture, larger, with names. */
export function drawBigMap(canvas, world, player, rivals) {
  const ctx = canvas.getContext('2d');
  const s = canvas.width / WORLD_SIZE;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#0b0630');
  bg.addColorStop(1, '#1a0f38');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Route.
  ctx.strokeStyle = 'rgba(57,230,255,0.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  world.route.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * s, p.y * s) : ctx.lineTo(p.x * s, p.y * s)));
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  // Landmarks with names.
  ctx.textAlign = 'center';
  for (const lm of world.landmarks) {
    ctx.fillStyle = lm.color;
    ctx.beginPath();
    ctx.arc(lm.x * s, lm.y * s, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 19px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(lm.name.toUpperCase(), lm.x * s, lm.y * s - 22);
    if (lm.visited) {
      ctx.font = '15px Trebuchet MS, sans-serif';
      ctx.fillStyle = '#2affc4';
      ctx.fillText('✓ visited', lm.x * s, lm.y * s + 34);
    }
  }
  // Relics.
  for (const relic of world.relics) {
    if (relic.taken) continue;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(relic.x * s, relic.y * s - 9);
    ctx.lineTo(relic.x * s + 7, relic.y * s);
    ctx.lineTo(relic.x * s, relic.y * s + 9);
    ctx.lineTo(relic.x * s - 7, relic.y * s);
    ctx.closePath();
    ctx.fill();
  }
  // Player.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(player.x * s, player.y * s, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#39e6ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(player.x * s, player.y * s, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#39e6ff';
  ctx.fillText('YOU', player.x * s, player.y * s - 22);
}
