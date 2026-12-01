// crafting.js — the five recipes. Every recipe spends a resource the
// player could have spent elsewhere: wood for fire OR spear, fruit for
// food OR torch resin. The raft is the goal and only unlocks on day 5.

import { nearestSand, isWater } from './island.js';

export const RECIPES = [
  { id: 'campfire', name: 'Api Unggun', icon: '🔥', cost: { wood: 5, stone: 3 },
    desc: 'Cahaya + hangat di malam hari', place: 'campfire' },
  { id: 'torch', name: 'Obor', icon: '🕯️', cost: { wood: 2, fiber: 1 },
    desc: 'Cahaya yang dibawa-bawa', item: 'torch' },
  { id: 'spear', name: 'Tombak', icon: '🔱', cost: { wood: 3, stone: 2 },
    desc: 'Senjata lawan babi & ular', item: 'spear' },
  { id: 'shelter', name: 'Pondok', icon: '⛺', cost: { wood: 10, stone: 4 },
    desc: 'Berlindung dari badai & dingin', place: 'shelter' },
  { id: 'raft', name: 'Rakit', icon: '⛵', cost: { wood: 20, fiber: 6 },
    desc: 'Kabur dari pulau — terbuka Hari 5', place: 'raft', minDay: 5 },
];

export const COST_LABEL = {
  wood: 'Kayu', stone: 'Batu', fruit: 'Buah', fiber: 'Serat', meat: 'Daging',
};

export function canCraft(S, r) {
  if (r.minDay && S.time.day < r.minDay) return { ok: false, why: 'Terbuka Hari ' + r.minDay };
  for (const k of Object.keys(r.cost)) {
    if ((S.inv[k] || 0) < r.cost[k]) return { ok: false, why: 'Kurang ' + COST_LABEL[k] + ' (' + (S.inv[k] || 0) + '/' + r.cost[k] + ')' };
  }
  if (r.item === 'torch' && S.player.torch) return { ok: false, why: 'Kamu sudah punya obor.' };
  if (r.item === 'spear' && S.player.spear) return { ok: false, why: 'Kamu sudah punya tombak.' };
  return { ok: true };
}

export function craft(S, id) {
  const r = RECIPES.find((x) => x.id === id);
  if (!r) return false;
  const chk = canCraft(S, r);
  if (!chk.ok) { S.addMessage(chk.why); return false; }
  for (const k of Object.keys(r.cost)) S.inv[k] -= r.cost[k];

  if (r.place === 'campfire' || r.place === 'shelter') {
    const p = S.player;
    const bx = p.x + p.dir * 56;
    const by = p.y + 30;
    S.buildings.push({ kind: r.place, x: bx, y: by, lit: r.place === 'campfire' });
    S.addMessage(r.name + ' selesai! ' + (r.place === 'campfire' ? 'Api menyala.' : 'Ada tempat berteduh.'));
  } else if (r.place === 'raft') {
    const p = S.player;
    const spot = nearestSand(p.x, p.y, 700) || { x: 1700, y: 600 };
    S.buildings.push({ kind: 'raft', x: spot.x, y: spot.y, lit: false });
    S.addMessage('Rakit selesai di pantai! Dekati dan tekan E untuk berlayar.');
  } else if (r.item === 'torch') {
    S.player.torch = true;
    S.player.torchLit = true;
    S.addMessage('Obor menyala — malam tidak segelap dulu.');
  } else if (r.item === 'spear') {
    S.player.spear = true;
    S.addMessage('Tombak di tangan. Babi hutan, awas!');
  }
  S.stats.crafted += 1;
  S.sfx.craft();
  return true;
}
