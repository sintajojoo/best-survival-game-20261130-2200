// creatures.js — the island's threats: wild boars and snakes. Boars wander
// by day and hunt at night; snakes lie in the grass and strike at close
// range. Both can be driven off or killed with a spear, and both drop meat.

import { isNight } from './daynight.js';
import { isWater } from './island.js';

export function spawnCreature(S, kind, x, y) {
  S.creatures.push({
    kind, x, y,
    hp: kind === 'boar' ? 50 : 20,
    state: 'wander', tx: x, ty: y,
    atkCd: 0, wanderT: 0, flash: 0, retreatT: 0,
    speed: kind === 'boar' ? 96 : 74,
  });
}

function pickWanderTarget(S, c) {
  c.tx = c.x + S.rng.range(-160, 160);
  c.ty = c.y + S.rng.range(-120, 120);
  c.tx = Math.max(80, Math.min(1840, c.tx));
  c.ty = Math.max(80, Math.min(1120, c.ty));
  c.wanderT = S.rng.range(2, 5);
}

function stepToward(S, c, tx, ty, dt, speed) {
  const dx = tx - c.x;
  const dy = ty - c.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  const nx = c.x + (dx / d) * speed * dt;
  const ny = c.y + (dy / d) * speed * dt;
  if (!isWater(nx, ny)) c.x = nx;
  if (!isWater(c.x, ny)) c.y = ny;
}

export function updateCreatures(S, dt) {
  const p = S.player;
  const night = isNight(S.time.minutes);
  for (const c of S.creatures) {
    if (c.flash > 0) c.flash -= dt;
    if (c.atkCd > 0) c.atkCd -= dt;
    const d = Math.hypot(p.x - c.x, p.y - c.y);

    if (c.kind === 'boar') {
      if (c.retreatT > 0) {
        c.retreatT -= dt;
        stepToward(S, c, c.x + (c.x - p.x), c.y + (c.y - p.y), dt, 150);
      } else if (night) {
        if (d < 340) {
          stepToward(S, c, p.x, p.y, dt, c.speed + 18);
          if (d < 36 && c.atkCd <= 0) {
            c.atkCd = 1.2;
            hurtPlayer(S, 12, c);
          }
        } else {
          c.wanderT -= dt;
          if (c.wanderT <= 0) pickWanderTarget(S, c);
          stepToward(S, c, c.tx, c.ty, dt, c.speed * 0.5);
        }
      } else {
        // By day a boar keeps its distance; get close and it bolts.
        if (d < 120) {
          stepToward(S, c, c.x + (c.x - p.x), c.y + (c.y - p.y), dt, 150);
        } else {
          c.wanderT -= dt;
          if (c.wanderT <= 0) pickWanderTarget(S, c);
          stepToward(S, c, c.tx, c.ty, dt, c.speed * 0.4);
        }
      }
    } else {
      // Snake: waits in the grass, strikes once, then slinks away.
      if (c.retreatT > 0) {
        c.retreatT -= dt;
        stepToward(S, c, c.x + (c.x - p.x), c.y + (c.y - p.y), dt, 120);
      } else if (d < 240) {
        stepToward(S, c, p.x, p.y, dt, c.speed);
        if (d < 46 && c.atkCd <= 0) {
          c.atkCd = 2.2;
          c.retreatT = 1.6;
          hurtPlayer(S, 8, c);
        }
      } else {
        c.wanderT -= dt;
        if (c.wanderT <= 0) pickWanderTarget(S, c);
        stepToward(S, c, c.tx, c.ty, dt, c.speed * 0.35);
      }
    }
  }
  // The dead drop meat and are cleared.
  for (let i = S.creatures.length - 1; i >= 0; i--) {
    const c = S.creatures[i];
    if (c.hp <= 0) {
      S.creatures.splice(i, 1);
      S.drops.push({ kind: 'meat', x: c.x, y: c.y, amount: 2 });
      S.stats.kills += 1;
      S.addMessage(c.kind === 'boar' ? 'Babi hutan tumbang! Daging tertinggal.' : 'Ular itu mati. Daging tertinggal.');
    }
  }
}

function hurtPlayer(S, dmg, c) {
  const p = S.player;
  if (p.hurtCd > 0 || S.phase !== 'play') return;
  p.hurtCd = 0.7;
  p.hp = Math.max(0, p.hp - dmg);
  const ang = Math.atan2(p.y - c.y, p.x - c.x);
  p.x += Math.cos(ang) * 18;
  p.y += Math.sin(ang) * 18;
  S.sfx.hurt();
  S.addMessage(c.kind === 'boar' ? 'Babi menyeruduk! -' + dmg + ' HP' : 'Ular menggigit! -' + dmg + ' HP');
  if (p.hp <= 0) S.phase = 'over';
}

// At nightfall the island wakes up: boars and a snake appear near the player.
export function spawnNightThreats(S) {
  const p = S.player;
  const n = 2 + Math.floor(S.time.day / 2);
  for (let i = 0; i < n; i++) {
    const ang = S.rng.range(0, Math.PI * 2);
    const r = S.rng.range(420, 560);
    let x = p.x + Math.cos(ang) * r;
    let y = p.y + Math.sin(ang) * r;
    x = Math.max(120, Math.min(1800, x));
    y = Math.max(120, Math.min(1080, y));
    if (isWater(x, y)) { x = p.x + 420; y = p.y; }
    spawnCreature(S, 'boar', x, y);
  }
  spawnCreature(S, 'snake', Math.max(120, Math.min(1800, p.x + S.rng.range(-350, 350))), Math.max(120, Math.min(1080, p.y + S.rng.range(-300, 300))));
  S.addMessage('Malam tiba — babi hutan dan ular keluar!');
  S.sfx.boar();
}

// At dawn the threats melt away into the jungle.
export function clearDawnThreats(S) {
  if (S.creatures.length > 0) {
    S.addMessage('Fajar: ancaman kembali ke hutan.');
    S.creatures.length = 0;
  }
}

// Dropped meat is picked up by walking over it.
export function updateDrops(S) {
  const p = S.player;
  for (let i = S.drops.length - 1; i >= 0; i--) {
    const d = S.drops[i];
    if (Math.hypot(p.x - d.x, p.y - d.y) < 34) {
      S.drops.splice(i, 1);
      if (d.kind === 'meat') {
        S.inv.meat += d.amount;
        S.addMessage('+' + d.amount + ' Daging');
        S.sfx.pickup();
      }
    }
  }
}
