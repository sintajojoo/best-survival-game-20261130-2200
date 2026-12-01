// player.js — walking, sprinting with stamina, gathering, drinking,
// eating, attacking, and the slow drains (hunger, thirst, cold, wounds)
// that make the island a survival game instead of a walk.

import { solidAt, nearestGatherable, isWater } from './island.js';
import { isNight } from './daynight.js';

export function createPlayer(x, y) {
  return {
    x, y, dir: 1, moving: false, walkT: 0,
    hp: 100, hunger: 100, thirst: 100, stamina: 100,
    gather: null, gatherT: 0, drinkT: 0,
    attackCd: 0, hurtCd: 0, swing: 0, swingDir: 1,
    spear: false, torch: false, torchLit: false,
  };
}

const GATHER_TIME = 0.7;

function tryGather(S, dt) {
  const p = S.player;
  const near = nearestGatherable(S.world, p.x, p.y, 70);
  if (!near) { p.gather = null; p.gatherT = 0; return; }
  if (!p.gather || p.gather.obj !== near.obj) { p.gather = near; p.gatherT = 0; }
  p.gatherT += dt;
  if (p.gatherT >= GATHER_TIME) {
    p.gatherT = 0;
    const o = near.obj;
    o.amount -= 1;
    if (near.kind === 'tree') {
      if (o.kind === 'palm') { S.inv.wood += 1; S.inv.fruit += 1; S.addMessage('+1 Kayu, +1 Kelapa dari palem'); }
      else { S.inv.wood += 2; S.addMessage('+2 Kayu'); }
      S.particles.push({ x: o.x, y: o.y - 20, kind: 'leaf', t: 0.8 });
    } else if (near.kind === 'rock') {
      S.inv.stone += 2; S.addMessage('+2 Batu');
      S.particles.push({ x: o.x, y: o.y - 10, kind: 'chip', t: 0.6 });
    } else {
      S.inv.fruit += 1; S.inv.fiber += 1; S.addMessage('+1 Buah, +1 Serat');
      S.particles.push({ x: o.x, y: o.y - 10, kind: 'leaf', t: 0.8 });
    }
    S.stats.gathered += 1;
    S.sfx.chop();
    if (o.amount <= 0) S.addMessage(near.kind === 'tree' ? 'Pohon itu tumbang.' : near.kind === 'rock' ? 'Batu itu habis.' : 'Semak itu habis.');
  }
}

function tryDrink(S, dt) {
  const p = S.player;
  const pond = S.world.pond;
  const d = Math.hypot(p.x - pond.x, p.y - pond.y);
  if (d < pond.r + 26) {
    p.drinkT += dt;
    if (p.drinkT > 0.9) {
      p.drinkT = 0;
      p.thirst = Math.min(100, p.thirst + 34);
      S.sfx.drink();
      S.addMessage('Minum air segar. Haus pulih.');
    }
    return true;
  }
  p.drinkT = 0;
  return false;
}

function nearWarmth(S) {
  const p = S.player;
  if (p.torch && p.torchLit) return true;
  for (const b of S.buildings) {
    if (b.kind === 'campfire' && b.lit && Math.hypot(p.x - b.x, p.y - b.y) < 230) return true;
    if (b.kind === 'shelter' && Math.hypot(p.x - b.x, p.y - b.y) < 130) return true;
  }
  return false;
}

export function updatePlayer(S, input, dt) {
  const p = S.player;
  if (S.phase !== 'play') return;

  // --- movement ---
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len; my /= len;
    p.moving = true;
    p.walkT += dt;
    if (mx !== 0) p.dir = mx > 0 ? 1 : -1;
    const sprint = input.sprint && p.stamina > 1;
    const speed = sprint ? 265 : 175;
    if (sprint) p.stamina = Math.max(0, p.stamina - 22 * dt);
    const nx = p.x + mx * speed * dt;
    const ny = p.y + my * speed * dt;
    if (!solidAt(S.world, nx, p.y)) p.x = nx;
    if (!solidAt(S.world, p.x, ny)) p.y = ny;
    if (isWater(p.x, p.y)) { p.x -= mx * speed * dt; p.y -= my * speed * dt; }
  } else {
    p.moving = false;
  }
  if (!input.sprint || len === 0) p.stamina = Math.min(100, p.stamina + 13 * dt);

  // --- interact: gather, drink, relight, board the raft ---
  if (input.action) {
    const raft = S.buildings.find((b) => b.kind === 'raft' && Math.hypot(p.x - b.x, p.y - b.y) < 90);
    if (raft && S.time.day >= 5) {
      S.phase = 'escape';
      S.sfx.win();
      return;
    }
    const fire = S.buildings.find((b) => b.kind === 'campfire' && !b.lit && Math.hypot(p.x - b.x, p.y - b.y) < 70);
    if (fire && S.inv.wood >= 1) {
      S.inv.wood -= 1;
      fire.lit = true;
      S.sfx.fire();
      S.addMessage('Api menyala lagi!');
    } else if (!tryDrink(S, dt)) {
      tryGather(S, dt);
    }
  } else {
    p.gather = null;
    p.gatherT = 0;
    p.drinkT = 0;
  }

  // --- attack ---
  if (p.attackCd > 0) p.attackCd -= dt;
  if (p.swing > 0) p.swing -= dt;
  if (input.attack && p.attackCd <= 0) {
    p.attackCd = 0.45;
    p.swing = 0.28;
    p.swingDir = p.dir;
    const reach = p.spear ? 88 : 48;
    const dmg = p.spear ? 26 : 8;
    for (const c of S.creatures) {
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < reach) {
        const ang = Math.atan2(c.y - p.y, c.x - p.x);
        const facing = p.dir > 0 ? 0 : Math.PI;
        let diff = Math.abs(ang - facing);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 1.2) {
          c.hp -= dmg;
          c.flash = 0.2;
          c.x += Math.cos(ang) * 14;
          c.y += Math.sin(ang) * 14;
          S.particles.push({ x: c.x, y: c.y - 10, kind: 'hit', t: 0.4 });
        }
      }
    }
    S.sfx.chop();
  }

  // --- drains ---
  const night = isNight(S.time.minutes);
  p.hunger = Math.max(0, p.hunger - dt * (night ? 0.21 : 0.14));
  p.thirst = Math.max(0, p.thirst - dt * 0.23);
  if (p.hurtCd > 0) p.hurtCd -= dt;
  if (p.hunger <= 0) p.hp -= 2 * dt;
  if (p.thirst <= 0) p.hp -= 3 * dt;
  if (night && !nearWarmth(S)) {
    p.hp -= 1.2 * dt;
    if (Math.floor(S.elapsed * 2) !== Math.floor((S.elapsed - dt) * 2)) {
      S.particles.push({ x: p.x, y: p.y - 24, kind: 'cold', t: 0.7 });
    }
  }
  if (p.hp > 0 && p.hp < 100 && p.hunger > 25 && p.thirst > 25 && (!night || nearWarmth(S))) {
    p.hp = Math.min(100, p.hp + 1.6 * dt);
  }
  if (p.hp <= 0) {
    p.hp = 0;
    S.phase = 'over';
  }
}

export function eatBestFood(S) {
  const p = S.player;
  if (S.inv.meat > 0) {
    S.inv.meat -= 1;
    p.hunger = Math.min(100, p.hunger + 42);
    p.hp = Math.min(100, p.hp + 4);
    S.stats.eaten += 1;
    S.sfx.eat();
    S.addMessage('Makan daging. Lapar pulih banyak.');
  } else if (S.inv.fruit > 0) {
    S.inv.fruit -= 1;
    p.hunger = Math.min(100, p.hunger + 26);
    p.thirst = Math.min(100, p.thirst + 8);
    S.stats.eaten += 1;
    S.sfx.eat();
    S.addMessage('Makan buah. Lapar pulih.');
  } else {
    S.addMessage('Tidak ada makanan. Cari buah atau berburu.');
  }
}
