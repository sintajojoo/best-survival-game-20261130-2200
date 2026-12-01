// main.js — the game loop: clock, weather, player, creatures, camera and
// the title / game-over / escape flow. In shot mode (?shot=name) the loop
// renders one frozen, staged frame and raises window.__shotReady.

import { createState, resetRun, TIME_SCALE } from './state.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { updatePlayer, eatBestFood } from './player.js';
import { updateCreatures, updateDrops, spawnNightThreats, clearDawnThreats } from './creatures.js';
import { updateWeather } from './weather.js';
import { craft } from './crafting.js';
import { isNight } from './daynight.js';
import { stageShot } from './shots.js';
import { ensureAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
input.attach(canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

let S = shotName ? stageShot(shotName) : createState(20261130);

function regrowAtDawn(S) {
  for (const t of S.world.trees) t.amount = t.max;
  for (const r of S.world.rocks) r.amount = r.max;
  for (const b of S.world.bushes) b.amount = b.max;
}

function update(S, dt) {
  S.elapsed += dt;
  if (S.phase !== 'play') return;

  // --- clock ---
  S.time.minutes += dt * TIME_SCALE;
  if (S.time.minutes >= 1440) {
    S.time.minutes -= 1440;
    S.time.day += 1;
    regrowAtDawn(S);
    S.showBanner('HARI ' + S.time.day, 'Pohon dan semak tumbuh lagi. Rakit makin dekat.');
    S.sfx.dawn();
  }
  // Dusk spawns the night's threats; dawn clears them. State-based, not
  // crossing-based, so it also holds if the clock ever jumps.
  if (isNight(S.time.minutes) && !S.nightSpawned) {
    S.nightSpawned = true;
    S.stats.nights += 1;
    S.showBanner('MALAM ' + S.time.day, 'Babi hutan dan ular keluar. Dekat api!');
    spawnNightThreats(S);
  }
  if (!isNight(S.time.minutes) && S.nightSpawned && S.time.minutes >= 360) {
    S.nightSpawned = false;
    clearDawnThreats(S);
  }

  updateWeather(S, dt);
  updatePlayer(S, input, dt);
  updateCreatures(S, dt);
  updateDrops(S);

  // Particles and messages age out.
  for (let i = S.particles.length - 1; i >= 0; i--) {
    S.particles[i].t -= dt;
    if (S.particles[i].t <= 0) S.particles.splice(i, 1);
  }
  for (const m of S.messages) m.t -= dt;
  S.messages = S.messages.filter((m) => m.t > 0);
  if (S.banner) {
    S.banner.t -= dt;
    if (S.banner.t <= 0) S.banner = null;
  }

  // Camera follows the player, clamped to the island.
  const tx = Math.max(0, Math.min(640, S.player.x - 640));
  const ty = Math.max(0, Math.min(400, S.player.y - 400));
  S.camera.x += (tx - S.camera.x) * Math.min(1, 8 * dt);
  S.camera.y += (ty - S.camera.y) * Math.min(1, 8 * dt);
}

function handleKeys(S) {
  if (input.wasPressed('Enter')) {
    if (S.phase === 'title') {
      ensureAudio();
      S.phase = 'play';
      S.showBanner('HARI 1 — BERTAHANLAH', 'Kumpulkan kayu dan buah sebelum malam.');
    }
  }
  if (input.wasPressed('KeyR') && (S.phase === 'over' || S.phase === 'escape')) {
    resetRun(S);
    S.phase = 'play';
    S.showBanner('HARI 1 — BERTAHANLAH', 'Kumpulkan kayu dan buah sebelum malam.');
  }
  if (S.phase !== 'play') return;
  if (input.wasPressed('KeyM')) {
    S.muted = toggleMute();
    S.addMessage(S.muted ? 'Suara mati.' : 'Suara hidup.');
  }
  if (input.wasPressed('KeyC') || input.wasPressed('Tab')) {
    S.craftOpen = !S.craftOpen;
    ensureAudio();
  }
  if (input.wasPressed('KeyQ')) eatBestFood(S);
  if (S.craftOpen) {
    if (input.wasPressed('ArrowUp')) S.craftSel = (S.craftSel + 4) % 5;
    if (input.wasPressed('ArrowDown')) S.craftSel = (S.craftSel + 1) % 5;
    const ids = ['campfire', 'torch', 'spear', 'shelter', 'raft'];
    for (let i = 0; i < 5; i++) {
      if (input.wasPressed('Digit' + (i + 1))) craft(S, ids[i]);
    }
    if (input.wasPressed('Enter')) craft(S, ids[S.craftSel]);
  }
}

// Test hooks for the Playwright playtest (not part of the visible game).
window.__game = {
  get state() { return S; },
  version: 'pulau-terakhir-v1',
  skipTo(day, minutes) {
    S.time.day = day;
    S.time.minutes = minutes;
  },
  give(inv) {
    Object.assign(S.inv, inv);
  },
  start() {
    if (S.phase === 'title') { S.phase = 'play'; }
  },
  craft(id) { return craft(S, id); },
};

if (shotName) {
  // Frozen frame: render once, then signal readiness.
  draw(ctx, S);
  requestAnimationFrame(() => {
    draw(ctx, S);
    window.__shotReady = true;
  });
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    input.poll();
    handleKeys(S);
    update(S, dt);
    draw(ctx, S);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
