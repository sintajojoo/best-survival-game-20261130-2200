// weather.js — clear, cloudy, rain and storm. Rain and storm put out a lit
// campfire, which is the game's central trade-off: wood spent on fire can be
// lost to the sky, and a storm night without shelter is dangerous.

export function createWeather(rng) {
  return { kind: 'clear', timer: rng.range(45, 90), flash: 0 };
}

export function updateWeather(S, dt) {
  const w = S.weather;
  w.timer -= dt;
  if (w.timer <= 0) {
    const r = S.rng.next();
    w.kind = r < 0.55 ? 'clear' : r < 0.8 ? 'cloudy' : r < 0.93 ? 'rain' : 'storm';
    w.timer = S.rng.range(35, 80);
    if (w.kind === 'rain') S.addMessage('Hujan turun — api bisa padam.');
    if (w.kind === 'storm') {
      S.addMessage('Badai datang! Berlindunglah di pondok.');
      S.sfx.thunder();
    }
  }
  if (w.kind === 'storm' && S.rng.chance(dt * 0.06)) w.flash = 0.28;
  if (w.flash > 0) w.flash -= dt;
  if (w.kind === 'rain' || w.kind === 'storm') {
    for (const b of S.buildings) {
      if (b.kind === 'campfire' && b.lit) {
        b.lit = false;
        S.addMessage('Api unggun padam oleh hujan!');
      }
    }
  }
}

export function isRaining(S) {
  return S.weather.kind === 'rain' || S.weather.kind === 'storm';
}
