// state.js — the one place a fresh game state is built: world, player,
// inventory, clock, weather and the run's statistics. Shots and the live
// game both start from here, so a staged frame and a real playthrough
// share exactly the same rules.

import { makeRng } from './rng.js';
import { generateIsland } from './island.js';
import { createPlayer } from './player.js';
import { createWeather } from './weather.js';
import { sfx } from './audio.js';

export const SEED = 20261130;
export const TIME_SCALE = 4; // game minutes per real second (a day = 6 min)

export function createState(seed) {
  const rng = makeRng(seed);
  const S = {
    seed,
    rng,
    sfx,
    world: generateIsland(seed),
    player: createPlayer(880, 760),
    inv: { wood: 0, stone: 0, fruit: 2, fiber: 0, meat: 0 },
    buildings: [],
    creatures: [],
    drops: [],
    particles: [],
    time: { day: 1, minutes: 7 * 60 },
    weather: null,
    stats: { gathered: 0, crafted: 0, kills: 0, nights: 0, eaten: 0 },
    camera: { x: 0, y: 0 },
    messages: [],
    phase: 'title', // title | play | over | escape
    craftOpen: false,
    craftSel: 0,
    banner: null,
    shot: null,
    shotOverlay: null,
    elapsed: 0,
    nightSpawned: false,
    muted: false,
  };
  S.weather = createWeather(rng);
  S.addMessage = (text) => {
    S.messages.push({ text, t: 6 });
    if (S.messages.length > 4) S.messages.shift();
  };
  S.showBanner = (text, sub) => { S.banner = { text, sub: sub || '', t: 3.2 }; };
  return S;
}

export function resetRun(S) {
  const fresh = createState(S.seed);
  for (const k of Object.keys(fresh)) S[k] = fresh[k];
}
