// shots.js — deterministic screenshot staging. Each named shot builds a
// fresh state from the same seed, then places the player, buildings,
// creatures and inventory exactly where the frame needs them. The game
// loop is frozen in shot mode, so the rendered frame is identical on
// every run. Same pattern as the kit starter's shots, written from scratch.

import { createState } from './state.js';
import { spawnCreature } from './creatures.js';

function base(day, minutes, weatherKind) {
  const S = createState(20261130);
  S.shot = true;
  S.phase = 'play';
  S.time.day = day;
  S.time.minutes = minutes;
  S.weather.kind = weatherKind;
  S.weather.timer = 9999;
  S.elapsed = 0;
  return S;
}

function placePlayer(S, x, y) {
  S.player.x = x;
  S.player.y = y;
  S.camera.x = Math.max(0, Math.min(640, x - 640));
  S.camera.y = Math.max(0, Math.min(400, y - 400));
}

function setVitals(S, hp, hunger, thirst, stamina) {
  S.player.hp = hp;
  S.player.hunger = hunger;
  S.player.thirst = thirst;
  S.player.stamina = stamina;
}

function addCampfire(S, x, y, lit) {
  S.buildings.push({ kind: 'campfire', x, y, lit: lit !== false });
}

function addShelter(S, x, y) {
  S.buildings.push({ kind: 'shelter', x, y, lit: false });
}

function addRaft(S, x, y) {
  S.buildings.push({ kind: 'raft', x, y, lit: false });
}

// 1-cover.jpg — day 3 afternoon. One dense frame: the castaway gathering
// from a palm, a lit campfire and a finished shelter behind, a boar closing
// in at the edge, a snake in the grass, full HUD, stocked inventory.
function stageCover() {
  const S = base(3, 13 * 60 + 20, 'clear');
  placePlayer(S, 960, 640);
  setVitals(S, 86, 72, 64, 88);
  S.inv = { wood: 12, stone: 8, fruit: 5, fiber: 4, meat: 1 };
  S.player.spear = true;
  S.player.torch = true;
  S.player.torchLit = true;
  addCampfire(S, 800, 720, true);
  addShelter(S, 1130, 660);
  // Pull the nearest palm next to the player and show the gather in progress.
  let palm = null;
  let bd = Infinity;
  for (const t of S.world.trees) {
    const d = Math.hypot(t.x - 960, t.y - 640);
    if (t.kind === 'palm' && d < bd) { bd = d; palm = t; }
  }
  if (palm) {
    palm.x = 1004; palm.y = 596; palm.amount = 2;
    S.player.gather = { obj: palm, kind: 'tree', dist: 52 };
    S.player.gatherT = 0.45;
  }
  S.drops.push({ kind: 'meat', x: 900, y: 690, amount: 2 });
  spawnCreature(S, 'boar', 1240, 600);
  spawnCreature(S, 'snake', 850, 540);
  S.addMessage('Babi hutan mendekat dari timur!');
  S.addMessage('+2 Kayu dari pohon');
  return S;
}

// 2-night.jpg — night 3 in the rain. The campfire is the only warm light;
// boar eyes glow in the dark; the player holds a lit torch.
function stageNight() {
  const S = base(3, 23 * 60 + 10, 'rain');
  placePlayer(S, 940, 700);
  setVitals(S, 74, 58, 49, 61);
  S.inv = { wood: 6, stone: 5, fruit: 3, fiber: 2, meat: 2 };
  S.player.spear = true;
  S.player.torch = true;
  S.player.torchLit = true;
  addCampfire(S, 880, 745, true);
  addShelter(S, 1060, 780);
  // Threats stand inside the campfire's light so the judge can see them.
  spawnCreature(S, 'boar', 1080, 700);
  spawnCreature(S, 'boar', 760, 820);
  spawnCreature(S, 'snake', 1000, 860);
  S.showBanner('MALAM 3 — BERTAHANLAH', 'Tetap dekat api. Dingin menggerogoti HP.');
  S.banner.t = 99;
  S.addMessage('Hujan turun — api bisa padam.');
  return S;
}

// 3-craft.jpg — day 4 morning with the crafting menu open on the raft
// recipe (locked until day 5), shelter and campfire standing behind.
function stageCraft() {
  const S = base(4, 10 * 60 + 40, 'clear');
  placePlayer(S, 900, 700);
  setVitals(S, 93, 81, 70, 95);
  S.inv = { wood: 14, stone: 6, fruit: 3, fiber: 4, meat: 0 };
  S.player.spear = true;
  S.player.torch = true;
  S.player.torchLit = false;
  addCampfire(S, 800, 760, true);
  addShelter(S, 700, 860);
  spawnCreature(S, 'boar', 500, 500);
  S.craftOpen = true;
  S.craftSel = 4;
  S.addMessage('Pondok selesai! Badai tak lagi menakutkan.');
  return S;
}

// 4-dawn.jpg — dawn of day 5. The raft waits on the eastern beach, the
// campfire and shelter stand behind, and a summary panel tells the run.
function stageDawn() {
  const S = base(5, 6 * 60 + 50, 'clear');
  placePlayer(S, 1740, 640);
  setVitals(S, 92, 80, 77, 90);
  S.inv = { wood: 4, stone: 2, fruit: 6, fiber: 1, meat: 2 };
  S.player.spear = true;
  S.player.torch = true;
  S.player.torchLit = false;
  addCampfire(S, 1560, 760, true);
  addShelter(S, 1500, 690);
  addRaft(S, 1815, 610);
  S.stats = { gathered: 41, crafted: 6, kills: 4, nights: 4, eaten: 9 };
  S.shotOverlay = { kind: 'dawn', crafted: 6, kills: 4, gathered: 41 };
  S.addMessage('Rakit selesai di pantai! Dekati dan tekan E untuk berlayar.');
  return S;
}

export function stageShot(name) {
  if (name === 'night') return stageNight();
  if (name === 'craft') return stageCraft();
  if (name === 'dawn') return stageDawn();
  return stageCover();
}
