// daynight.js — the day clock: minutes since midnight, day/night phases,
// darkness level and the sky tint the renderer paints over the island.

export const DAY_START = 6 * 60;    // 06:00 — dawn
export const NIGHT_START = 18 * 60; // 18:00 — dusk

export function isNight(minutes) {
  return minutes < DAY_START || minutes >= NIGHT_START;
}

export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function phaseName(minutes) {
  if (minutes >= 5 * 60 && minutes < 7 * 60) return 'Fajar';
  if (minutes >= 7 * 60 && minutes < 17 * 60) return 'Siang';
  if (minutes >= 17 * 60 && minutes < 19 * 60) return 'Senja';
  return 'Malam';
}

// 0 in full daylight, ramping to 0.85 through dusk, back down at dawn.
export function darkness(minutes) {
  if (minutes >= 7 * 60 && minutes < 17 * 60) return 0;
  if (minutes >= 17 * 60 && minutes < 19 * 60) return ((minutes - 17 * 60) / 120) * 0.85;
  if (minutes >= 19 * 60 || minutes < 5 * 60) return 0.85;
  return (1 - (minutes - 5 * 60) / 120) * 0.85;
}

// Warm orange at dusk/dawn, deep blue at night; null in daylight.
export function skyTint(minutes) {
  if (minutes >= 17 * 60 && minutes < 19 * 60) return 'rgba(255,110,40,0.16)';
  if (minutes >= 5 * 60 && minutes < 7 * 60) return 'rgba(255,150,70,0.14)';
  if (isNight(minutes)) return 'rgba(20,40,120,0.10)';
  return null;
}
