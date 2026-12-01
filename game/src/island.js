// island.js — the tropical island: its shape, terrain zones and every
// gatherable node (palms, trees, rocks, bushes, pond). All placement is
// seeded, so the same seed always grows the same island.

import { makeRng } from './rng.js';

export const WORLD_W = 1920;
export const WORLD_H = 1200;
export const ISLAND = { cx: 960, cy: 600, rx: 880, ry: 520 };

// Elliptical distance from the island centre: <0.92 grass, 0.92–1.08 sand,
// >1.08 open water.
export function islandAt(x, y) {
  const dx = (x - ISLAND.cx) / ISLAND.rx;
  const dy = (y - ISLAND.cy) / ISLAND.ry;
  return dx * dx + dy * dy;
}
export function isWater(x, y) { return islandAt(x, y) > 1.08; }
export function isSand(x, y) {
  const d = islandAt(x, y);
  return d > 0.92 && d <= 1.08;
}
export function isLand(x, y) { return islandAt(x, y) <= 1.08; }

export function generateIsland(seed) {
  const rng = makeRng(seed);
  const trees = [];
  const rocks = [];
  const bushes = [];
  const decor = [];
  const clusters = [
    { x: 500, y: 350 }, { x: 1400, y: 380 }, { x: 420, y: 850 },
    { x: 1450, y: 850 }, { x: 960, y: 300 },
  ];
  for (const c of clusters) {
    const n = 6 + rng.int(0, 4);
    for (let i = 0; i < n; i++) {
      const x = c.x + rng.range(-170, 170);
      const y = c.y + rng.range(-110, 110);
      if (islandAt(x, y) < 0.85) {
        trees.push({ x, y, kind: rng.chance(0.6) ? 'palm' : 'tree', amount: 3, max: 3 });
      }
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = rng.range(220, 1700);
    const y = rng.range(200, 1000);
    if (islandAt(x, y) < 0.8) {
      trees.push({ x, y, kind: rng.chance(0.5) ? 'palm' : 'tree', amount: 3, max: 3 });
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = rng.range(220, 1700);
    const y = rng.range(200, 1000);
    if (islandAt(x, y) < 0.8) rocks.push({ x, y, amount: 3, max: 3 });
  }
  for (let i = 0; i < 18; i++) {
    const x = rng.range(220, 1700);
    const y = rng.range(200, 1000);
    if (islandAt(x, y) < 0.85) bushes.push({ x, y, amount: 2, max: 2 });
  }
  for (let i = 0; i < 46; i++) {
    const x = rng.range(150, 1770);
    const y = rng.range(150, 1050);
    if (islandAt(x, y) < 1.0) {
      decor.push({ x, y, kind: rng.pick(['flower', 'shell', 'grass', 'coral']), s: rng.range(0.7, 1.3) });
    }
  }
  const pond = { x: 1010, y: 780, r: 72 };
  return { w: WORLD_W, h: WORLD_H, trees, rocks, bushes, decor, pond };
}

// Trees and rocks block walking; bushes and the pond do not.
export function solidAt(world, x, y) {
  if (isWater(x, y)) return true;
  if (x < 24 || y < 24 || x > WORLD_W - 24 || y > WORLD_H - 24) return true;
  for (const t of world.trees) {
    if (t.amount > 0 && Math.hypot(x - t.x, y - t.y) < 22) return true;
  }
  for (const r of world.rocks) {
    if (r.amount > 0 && Math.hypot(x - r.x, y - r.y) < 24) return true;
  }
  return false;
}

export function nearestGatherable(world, x, y, maxD) {
  let best = null;
  let bd = maxD;
  const scan = (list, kind) => {
    for (const o of list) {
      if (o.amount <= 0) continue;
      const d = Math.hypot(x - o.x, y - o.y);
      if (d < bd) { bd = d; best = { obj: o, kind }; }
    }
  };
  scan(world.trees, 'tree');
  scan(world.rocks, 'rock');
  scan(world.bushes, 'bush');
  return best ? { obj: best.obj, kind: best.kind, dist: bd } : null;
}

// Find a sand tile near (x, y) to beach the raft on, searching outward.
export function nearestSand(x, y, maxR) {
  for (let r = 20; r <= maxR; r += 20) {
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      const px = x + Math.cos(ang) * r;
      const py = y + Math.sin(ang) * r;
      if (isSand(px, py)) return { x: px, y: py };
    }
  }
  return null;
}
