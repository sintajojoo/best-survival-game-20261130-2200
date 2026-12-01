// render.js — every pixel of the island: sea, sand, jungle, pond, the
// buildings, the creatures, the castaway, and the night itself — darkness
// painted as a layer with holes of warm light cut out around every flame.

import { islandAt, isSand, WORLD_W, WORLD_H } from './island.js';
import { darkness, skyTint } from './daynight.js';
import { isRaining } from './weather.js';
import { hash2 } from './rng.js';
import { drawHUD } from './hud.js';

const W = 1280;
const H = 800;

const lightCanvas = document.createElement('canvas');
lightCanvas.width = W;
lightCanvas.height = H;
const lctx = lightCanvas.getContext('2d');

export function draw(ctx, S) {
  const cam = S.camera;
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  drawSea(ctx, S);
  drawIsland(ctx, S);
  drawPond(ctx, S);
  drawDecor(ctx, S);
  drawDrops(ctx, S);
  drawBuildings(ctx, S);
  drawResources(ctx, S);
  drawCreatures(ctx, S);
  drawPlayer(ctx, S);
  drawParticles(ctx, S);
  ctx.restore();

  const tint = skyTint(S.time.minutes);
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
  if (S.weather.flash > 0) {
    ctx.fillStyle = 'rgba(255,255,230,' + Math.min(0.5, S.weather.flash * 1.6) + ')';
    ctx.fillRect(0, 0, W, H);
  }
  drawNight(ctx, S);
  if (isRaining(S)) drawRain(ctx, S);
  drawHUD(ctx, S);
}

function drawSea(ctx, S) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  g.addColorStop(0, '#0a5e8a');
  g.addColorStop(0.5, '#0b7a9e');
  g.addColorStop(1, '#095a80');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -40, WORLD_W + 80, WORLD_H + 80);
  // Slow wave arcs, phased by elapsed time so the sea is alive.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wx = hash2(i, 1) * WORLD_W;
    const wy = hash2(i, 2) * WORLD_H;
    const ph = (S.elapsed * 0.5 + i) % 1;
    ctx.globalAlpha = 0.25 * (1 - ph);
    ctx.beginPath();
    ctx.arc(wx, wy, 14 + ph * 26, 0, Math.PI);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawIsland(ctx, S) {
  // Sand ring, then grass heart.
  ctx.fillStyle = '#e9d29b';
  ctx.beginPath();
  ctx.ellipse(960, 600, 880, 520, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#79b657';
  ctx.beginPath();
  ctx.ellipse(960, 600, 810, 478, 0, 0, Math.PI * 2);
  ctx.fill();
  // Jungle shadow patches.
  ctx.fillStyle = 'rgba(34,110,48,0.35)';
  const patches = [[500, 350, 190, 120], [1400, 380, 200, 130], [420, 850, 180, 120], [1450, 850, 190, 120], [960, 300, 220, 110]];
  for (const [x, y, rx, ry] of patches) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass tufts.
  ctx.strokeStyle = 'rgba(40,100,40,0.5)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 130; i++) {
    const x = hash2(i, 3) * WORLD_W;
    const y = hash2(i, 4) * WORLD_H;
    if (islandAt(x, y) > 0.88) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y - 7);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 5, y - 6);
    ctx.stroke();
  }
  // Foam where the sea meets the sand.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(960, 600, 884, 524, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPond(ctx, S) {
  const pond = S.world.pond;
  ctx.fillStyle = '#3fa7d6';
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.r, pond.r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fd4f0';
  ctx.beginPath();
  ctx.ellipse(pond.x - 12, pond.y - 8, pond.r * 0.55, pond.r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.r + 6 + Math.sin(S.elapsed * 1.4) * 2, (pond.r + 6) * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDecor(ctx, S) {
  for (const d of S.world.decor) {
    if (d.kind === 'flower') {
      ctx.fillStyle = '#ff7eb6';
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(d.x + Math.cos(a) * 4 * d.s, d.y + Math.sin(a) * 4 * d.s, 3 * d.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2.5 * d.s, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'shell') {
      ctx.fillStyle = '#fff3e0';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 6 * d.s, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#e8b48a';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (d.kind === 'coral') {
      ctx.strokeStyle = '#ff8fa3';
      ctx.lineWidth = 3 * d.s;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 5 * d.s, d.y - 8 * d.s);
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + 4 * d.s, d.y - 9 * d.s);
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x, d.y - 10 * d.s);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(46,125,50,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3 * d.s, d.y - 8 * d.s);
      ctx.moveTo(d.x + 2, d.y);
      ctx.lineTo(d.x + 4 * d.s, d.y - 7 * d.s);
      ctx.stroke();
    }
  }
}

function drawDrops(ctx, S) {
  for (const d of S.drops) {
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.roundRect(d.x - 9, d.y - 7, 18, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#f5e6d0';
    ctx.beginPath();
    ctx.arc(d.x + 10, d.y - 4, 3, 0, Math.PI * 2);
    ctx.arc(d.x + 12, d.y + 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuildings(ctx, S) {
  for (const b of S.buildings) {
    if (b.kind === 'campfire') {
      // Stone ring.
      ctx.fillStyle = '#8d8d8d';
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(b.x + Math.cos(a) * 20, b.y + Math.sin(a) * 14, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Logs.
      ctx.strokeStyle = '#6d4c2f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(b.x - 12, b.y + 6); ctx.lineTo(b.x + 12, b.y - 6);
      ctx.moveTo(b.x - 12, b.y - 6); ctx.lineTo(b.x + 12, b.y + 6);
      ctx.stroke();
      if (b.lit) {
        const fl = 1 + Math.sin(S.elapsed * 9 + b.x) * 0.15;
        const g = ctx.createRadialGradient(b.x, b.y - 8, 2, b.x, b.y - 8, 34 * fl);
        g.addColorStop(0, 'rgba(255,230,120,0.95)');
        g.addColorStop(0.5, 'rgba(255,140,40,0.75)');
        g.addColorStop(1, 'rgba(255,80,20,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y - 8, 34 * fl, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffdd55';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y - 26 * fl);
        ctx.quadraticCurveTo(b.x + 9, b.y - 8, b.x, b.y + 2);
        ctx.quadraticCurveTo(b.x - 9, b.y - 8, b.x, b.y - 26 * fl);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PADAM', b.x, b.y - 26);
      }
    } else if (b.kind === 'shelter') {
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath();
      ctx.moveTo(b.x - 46, b.y + 22);
      ctx.lineTo(b.x, b.y - 44);
      ctx.lineTo(b.x + 46, b.y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a227';
      ctx.beginPath();
      ctx.moveTo(b.x - 46, b.y + 22);
      ctx.lineTo(b.x, b.y - 44);
      ctx.lineTo(b.x + 46, b.y + 22);
      ctx.lineTo(b.x + 34, b.y + 22);
      ctx.lineTo(b.x, b.y - 26);
      ctx.lineTo(b.x - 34, b.y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a2415';
      ctx.beginPath();
      ctx.moveTo(b.x - 14, b.y + 22);
      ctx.lineTo(b.x, b.y - 8);
      ctx.lineTo(b.x + 14, b.y + 22);
      ctx.closePath();
      ctx.fill();
    } else if (b.kind === 'raft') {
      ctx.fillStyle = '#a9804f';
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.roundRect(b.x - 52, b.y - 24 + k * 11, 104, 9, 4);
        ctx.fill();
      }
      ctx.strokeStyle = '#6d4c2f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - 22);
      ctx.lineTo(b.x, b.y - 78);
      ctx.stroke();
      ctx.fillStyle = '#fff8e0';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - 76);
      ctx.lineTo(b.x + 40, b.y - 30);
      ctx.lineTo(b.x, b.y - 30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⛵ RAKIT', b.x, b.y - 88);
    }
  }
}

function drawResources(ctx, S) {
  for (const t of S.world.trees) {
    if (t.amount <= 0) {
      // Stump: it regrows at dawn.
      ctx.fillStyle = '#8a6a42';
      ctx.beginPath();
      ctx.ellipse(t.x, t.y, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    if (t.kind === 'palm') {
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.quadraticCurveTo(t.x + 6, t.y - 26, t.x + 12, t.y - 44);
      ctx.stroke();
      ctx.strokeStyle = '#2e8b47';
      ctx.lineWidth = 5;
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k - 2) * 0.5;
        ctx.beginPath();
        ctx.moveTo(t.x + 12, t.y - 44);
        ctx.quadraticCurveTo(t.x + 12 + Math.cos(a) * 26, t.y - 44 + Math.sin(a) * 22, t.x + 12 + Math.cos(a) * 40, t.y - 44 + Math.sin(a) * 34);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.arc(t.x + 8, t.y - 38, 5, 0, Math.PI * 2);
      ctx.arc(t.x + 16, t.y - 36, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#6d4c2f';
      ctx.fillRect(t.x - 4, t.y - 18, 8, 22);
      ctx.fillStyle = '#3f9142';
      ctx.beginPath();
      ctx.arc(t.x, t.y - 30, 22, 0, Math.PI * 2);
      ctx.arc(t.x - 16, t.y - 16, 15, 0, Math.PI * 2);
      ctx.arc(t.x + 16, t.y - 16, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#57b25e';
      ctx.beginPath();
      ctx.arc(t.x - 6, t.y - 36, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    if (t.amount < t.max) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.amount + '/3', t.x, t.y - 52);
    }
  }
  for (const r of S.world.rocks) {
    if (r.amount <= 0) continue;
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath();
    ctx.moveTo(r.x - 18, r.y + 8);
    ctx.lineTo(r.x - 8, r.y - 14);
    ctx.lineTo(r.x + 10, r.y - 12);
    ctx.lineTo(r.x + 18, r.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c8ccd0';
    ctx.beginPath();
    ctx.moveTo(r.x - 8, r.y - 14);
    ctx.lineTo(r.x + 10, r.y - 12);
    ctx.lineTo(r.x + 2, r.y - 2);
    ctx.closePath();
    ctx.fill();
    if (r.amount < r.max) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.amount + '/3', r.x, r.y - 20);
    }
  }
  for (const b of S.world.bushes) {
    if (b.amount <= 0) continue;
    ctx.fillStyle = '#2f7d32';
    ctx.beginPath();
    ctx.arc(b.x, b.y - 6, 16, 0, Math.PI * 2);
    ctx.arc(b.x - 12, b.y + 2, 11, 0, Math.PI * 2);
    ctx.arc(b.x + 12, b.y + 2, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.arc(b.x - 6, b.y - 10, 3.5, 0, Math.PI * 2);
    ctx.arc(b.x + 7, b.y - 4, 3.5, 0, Math.PI * 2);
    ctx.arc(b.x + 1, b.y + 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCreatures(ctx, S) {
  const night = S.time.minutes < 360 || S.time.minutes >= 1080;
  for (const c of S.creatures) {
    ctx.save();
    ctx.translate(c.x, c.y);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (c.kind === 'boar') {
      const flash = c.flash > 0;
      ctx.fillStyle = flash ? '#a1887f' : '#6d4c41';
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(24, -4, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8d6e63';
      ctx.beginPath();
      ctx.ellipse(32, -2, 6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff8e1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(28, -12);
      ctx.lineTo(32, -18);
      ctx.moveTo(22, -12);
      ctx.lineTo(20, -18);
      ctx.stroke();
      ctx.fillStyle = '#4e342e';
      ctx.beginPath();
      ctx.arc(26, -6, 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (night) {
        ctx.fillStyle = 'rgba(255,224,130,0.35)';
        ctx.beginPath();
        ctx.arc(26, -6, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe082';
        ctx.beginPath();
        ctx.arc(26, -6, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#3e2723';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🐗', -34, -16);
    } else {
      // Snake: a wavy green body.
      ctx.strokeStyle = c.flash > 0 ? '#aed581' : '#43a047';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, 6);
      ctx.quadraticCurveTo(-6, -8, 6, 4);
      ctx.quadraticCurveTo(14, 10, 22, -2);
      ctx.stroke();
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.arc(24, -4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff5252';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, -4);
      ctx.lineTo(38, -4);
      ctx.stroke();
      if (night) {
        ctx.fillStyle = 'rgba(255,234,0,0.35)';
        ctx.beginPath();
        ctx.arc(25, -6, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffea00';
        ctx.beginPath();
        ctx.arc(25, -6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1b5e20';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🐍', -30, -14);
    }
    // Health pips when hurt.
    if (c.hp < (c.kind === 'boar' ? 50 : 20)) {
      const max = c.kind === 'boar' ? 50 : 20;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-20, -30, 40, 5);
      ctx.fillStyle = '#e5484d';
      ctx.fillRect(-19, -29, 38 * (c.hp / max), 3);
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, S) {
  const p = S.player;
  const bob = p.moving ? Math.sin(p.walkT * 10) * 2 : 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Torch glow behind the player.
  if (p.torch && p.torchLit) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    g.addColorStop(0, 'rgba(255,190,80,0.5)');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
  }
  // Legs.
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const step = p.moving ? Math.sin(p.walkT * 10) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(-4, 2); ctx.lineTo(-4 + step, 12);
  ctx.moveTo(4, 2); ctx.lineTo(4 - step, 12);
  ctx.stroke();
  // Body: teal shirt.
  ctx.fillStyle = '#00897b';
  ctx.beginPath();
  ctx.roundRect(-11, -14, 22, 18, 7);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(0, -22, 10, 0, Math.PI * 2);
  ctx.fill();
  // Hair.
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.arc(0, -25, 10, Math.PI, 0);
  ctx.fill();
  // Eyes look toward movement.
  ctx.fillStyle = '#212121';
  ctx.beginPath();
  ctx.arc(p.dir * 2 - 3, -22, 1.6, 0, Math.PI * 2);
  ctx.arc(p.dir * 2 + 4, -22, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Spear in hand.
  if (p.spear) {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(p.dir * 12, -6);
    ctx.lineTo(p.dir * 20, -38);
    ctx.stroke();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath();
    ctx.moveTo(p.dir * 20, -38);
    ctx.lineTo(p.dir * 16, -30);
    ctx.lineTo(p.dir * 24, -30);
    ctx.closePath();
    ctx.fill();
  }
  // Torch in the other hand.
  if (p.torch) {
    ctx.strokeStyle = '#6d4c2f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-p.dir * 12, -6);
    ctx.lineTo(-p.dir * 18, -30);
    ctx.stroke();
    if (p.torchLit) {
      ctx.fillStyle = '#ffca28';
      ctx.beginPath();
      ctx.arc(-p.dir * 18, -34, 5 + Math.sin(S.elapsed * 11) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Attack swing arc.
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -8, 34, p.swingDir > 0 ? -0.9 : Math.PI - 0.9, p.swingDir > 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Gather progress ring.
  if (p.gather && p.gatherT > 0) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -22, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -22, 20, -Math.PI / 2, -Math.PI / 2 + (p.gatherT / 0.7) * Math.PI * 2);
    ctx.stroke();
  }
  // Drinking indicator.
  if (p.drinkT > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💧 minum…', 0, -44);
  }
  ctx.restore();
}

function drawParticles(ctx, S) {
  for (const pt of S.particles) {
    const a = Math.max(0, pt.t);
    ctx.globalAlpha = Math.min(1, a * 2);
    if (pt.kind === 'leaf') {
      ctx.fillStyle = '#57b25e';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - (0.8 - pt.t) * 30, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'chip') {
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - (0.6 - pt.t) * 20, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'hit') {
      ctx.fillStyle = '#fff176';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦', pt.x, pt.y);
    } else if (pt.kind === 'cold') {
      ctx.fillStyle = '#b3e5fc';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🥶', pt.x, pt.y - (0.7 - pt.t) * 24);
    }
  }
  ctx.globalAlpha = 1;
}

function drawNight(ctx, S) {
  const dark = darkness(S.time.minutes);
  if (dark <= 0.01) return;
  lctx.clearRect(0, 0, W, H);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = 'rgba(6,12,38,' + (dark * 0.94).toFixed(3) + ')';
  lctx.fillRect(0, 0, W, H);
  lctx.globalCompositeOperation = 'destination-out';
  const cam = S.camera;
  const hole = (wx, wy, r) => {
    const sx = wx - cam.x;
    const sy = wy - cam.y;
    const g = lctx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(sx, sy, r, 0, Math.PI * 2);
    lctx.fill();
  };
  hole(S.player.x, S.player.y, S.player.torch && S.player.torchLit ? 210 : 120);
  for (const b of S.buildings) {
    if (b.kind === 'campfire' && b.lit) hole(b.x, b.y, 250);
    if (b.kind === 'shelter') hole(b.x, b.y, 90);
  }
  ctx.drawImage(lightCanvas, 0, 0);
}

function drawRain(ctx, S) {
  const n = S.weather.kind === 'storm' ? 150 : 90;
  ctx.strokeStyle = 'rgba(180,210,255,0.55)';
  ctx.lineWidth = 1.5;
  const t = Math.floor(S.elapsed * 24);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = hash2(i, 7) * W;
    const y = ((hash2(i, 8) + t * 0.05 + hash2(i, 9) * 0.4) % 1) * H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 16);
  }
  ctx.stroke();
}
