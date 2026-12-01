// hud.js — everything drawn on top of the world: the survival bars, the
// inventory, the objective, the crafting menu and the title / game-over /
// escape screens. The HUD uses the same warm wood-and-leaf palette as the
// island so it reads as part of the game, not pasted on it.

import { RECIPES, COST_LABEL, canCraft } from './crafting.js';
import { clockLabel, phaseName } from './daynight.js';

const W = 1280;
const H = 800;

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(12,26,18,' + (alpha === undefined ? 0.72 : alpha) + ')';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,180,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 2) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, fw, h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon + ' ' + label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(frac * 100)), x + w - 8, y + h / 2 + 0.5);
}

export function drawHUD(ctx, S) {
  const p = S.player;
  ctx.textBaseline = 'alphabetic';

  // ---- top strip: title, day + clock, weather ----
  ctx.fillStyle = 'rgba(10,24,16,0.78)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🏝️ PULAU TERAKHIR', 14, 31);
  ctx.textAlign = 'center';
  const weatherIcon = S.weather.kind === 'storm' ? '⛈️ Badai' : S.weather.kind === 'rain' ? '🌧️ Hujan' : S.weather.kind === 'cloudy' ? '☁️ Berawan' : '☀️ Cerah';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Hari ' + S.time.day + '  •  ' + clockLabel(S.time.minutes) + '  •  ' + phaseName(S.time.minutes), W / 2, 30);
  ctx.textAlign = 'right';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(weatherIcon, W - 14, 30);

  // ---- survival bars ----
  panel(ctx, 12, 58, 268, 118, 0.72);
  bar(ctx, 24, 70, 244, 20, p.hp / 100, '#e5484d', 'HP', '❤️');
  bar(ctx, 24, 96, 244, 20, p.hunger / 100, '#f5a623', 'Lapar', '🍖');
  bar(ctx, 24, 122, 244, 20, p.thirst / 100, '#3fa7ff', 'Haus', '💧');
  bar(ctx, 24, 148, 244, 20, p.stamina / 100, '#7ed957', 'Stamina', '⚡');

  // ---- inventory ----
  const items = [
    { k: 'wood', icon: '🪵', label: 'Kayu' },
    { k: 'stone', icon: '🪨', label: 'Batu' },
    { k: 'fruit', icon: '🥥', label: 'Buah' },
    { k: 'fiber', icon: '🌿', label: 'Serat' },
    { k: 'meat', icon: '🍖', label: 'Daging' },
  ];
  panel(ctx, 12, H - 66, 640, 54, 0.72);
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('TAS', 24, H - 44);
  let ix = 66;
  ctx.font = '17px system-ui, sans-serif';
  for (const it of items) {
    ctx.fillStyle = '#fff';
    ctx.fillText(it.icon + ' ' + S.inv[it.k], ix, H - 30);
    ix += 76;
  }
  ctx.fillStyle = p.spear ? '#ffd166' : 'rgba(255,255,255,0.45)';
  ctx.fillText(p.spear ? '🔱 Tombak' : '🔱 —', ix, H - 30);
  ix += 92;
  ctx.fillStyle = p.torch ? '#ffd166' : 'rgba(255,255,255,0.45)';
  ctx.fillText(p.torch ? '🕯️ Obor' : '🕯️ —', ix, H - 30);

  // ---- objective ----
  const hasRaft = S.buildings.some((b) => b.kind === 'raft');
  const goal = hasRaft
    ? '⛵ Rakit siap! Dekati rakit di pantai, tekan E untuk berlayar.'
    : S.time.day >= 5
      ? '⛵ Rakit terbuka! Kumpulkan 20 Kayu + 6 Serat, lalu berlayar.'
      : '🎯 Bertahan sampai Hari 5, lalu bangun rakit dan kabur. (' + (5 - S.time.day) + ' hari lagi)';
  panel(ctx, W - 462, H - 66, 450, 54, 0.72);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TUJUAN', W - 450, H - 44);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(goal, W - 450, H - 25);

  // ---- messages ----
  ctx.textAlign = 'left';
  ctx.font = '15px system-ui, sans-serif';
  let my = H - 84;
  for (let i = S.messages.length - 1; i >= 0; i--) {
    const m = S.messages[i];
    ctx.globalAlpha = Math.min(1, m.t / 1.5);
    ctx.fillStyle = '#fff';
    ctx.fillText('› ' + m.text, 16, my);
    my -= 22;
  }
  ctx.globalAlpha = 1;

  // ---- contextual prompt ----
  const prompt = contextPrompt(S);
  if (prompt && S.phase === 'play') {
    ctx.font = 'bold 17px system-ui, sans-serif';
    const tw = ctx.measureText(prompt).width;
    panel(ctx, W / 2 - tw / 2 - 16, H - 128, tw + 32, 34, 0.8);
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, W / 2, H - 105);
  }

  // ---- day banner ----
  if (S.banner && S.banner.t > 0) {
    ctx.globalAlpha = Math.min(1, S.banner.t);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    const bw = ctx.measureText(S.banner.text).width + 60;
    ctx.beginPath();
    ctx.roundRect(W / 2 - bw / 2, 120, bw, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(S.banner.text, W / 2, 150);
    if (S.banner.sub) {
      ctx.fillStyle = '#fff';
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText(S.banner.sub, W / 2, 174);
    }
    ctx.globalAlpha = 1;
  }

  if (S.craftOpen) drawCraftMenu(ctx, S);
  if (S.shotOverlay) drawShotOverlay(ctx, S);
  if (S.phase === 'title') drawTitle(ctx, S);
  if (S.phase === 'over') drawEndScreen(ctx, S, false);
  if (S.phase === 'escape') drawEndScreen(ctx, S, true);
}

function contextPrompt(S) {
  const p = S.player;
  const raft = S.buildings.find((b) => b.kind === 'raft' && Math.hypot(p.x - b.x, p.y - b.y) < 90);
  if (raft) return S.time.day >= 5 ? '[E] Naik rakit — KABUR!' : 'Rakit siap! Berlayar bisa mulai Hari 5.';
  const fire = S.buildings.find((b) => b.kind === 'campfire' && !b.lit && Math.hypot(p.x - b.x, p.y - b.y) < 70);
  if (fire) return S.inv.wood >= 1 ? '[E] Nyalakan api (1 Kayu)' : 'Api padam — butuh 1 Kayu.';
  if (p.gather && p.gather.obj) {
    const name = p.gather.kind === 'tree' ? (p.gather.obj.kind === 'palm' ? 'palem' : 'pohon') : p.gather.kind === 'rock' ? 'batu' : 'semak';
    return '[E] Kumpulkan ' + name + '…';
  }
  const pond = S.world.pond;
  if (Math.hypot(p.x - pond.x, p.y - pond.y) < pond.r + 26) return '[E] Minum air kolam';
  return null;
}

function drawCraftMenu(ctx, S) {
  const x = W - 360;
  const y = 120;
  const w = 348;
  const rowH = 86;
  const h = 52 + RECIPES.length * rowH + 44;
  panel(ctx, x, y, w, h, 0.88);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('🛠️  CRAFTING  [C untuk tutup]', x + 16, y + 32);
  RECIPES.forEach((r, i) => {
    const ry = y + 46 + i * rowH;
    const chk = canCraft(S, r);
    const sel = i === S.craftSel;
    if (sel) {
      ctx.fillStyle = 'rgba(255,209,102,0.22)';
      ctx.beginPath();
      ctx.roundRect(x + 8, ry, w - 16, rowH - 8, 8);
      ctx.fill();
    }
    ctx.fillStyle = chk.ok ? '#fff' : 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText((i + 1) + '. ' + r.icon + ' ' + r.name, x + 18, ry + 26);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(r.desc, x + 18, ry + 48);
    const cost = Object.keys(r.cost).map((k) => COST_LABEL[k] + ' ' + S.inv[k] + '/' + r.cost[k]).join('  •  ');
    ctx.fillStyle = chk.ok ? '#7ed957' : '#ff9a9a';
    ctx.fillText(cost, x + 18, ry + 68);
    if (!chk.ok) {
      ctx.fillStyle = '#ff9a9a';
      ctx.textAlign = 'right';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('🔒 ' + chk.why, x + w - 16, ry + 26);
      ctx.textAlign = 'left';
    }
  });
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Tekan 1–5 untuk membuat resep.', x + 16, y + h - 30);
  ctx.fillText('Kayu untuk api ATAU tombak — pilih!', x + 16, y + h - 12);
}

function drawShotOverlay(ctx, S) {
  const o = S.shotOverlay;
  if (o.kind === 'dawn') {
    panel(ctx, W / 2 - 330, 150, 660, 250, 0.9);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('🌅 HARI KE-5 — FAJAR', W / 2, 200);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('⛵ RAKIT SELESAI — WAKTUNYA KABUR!', W / 2, 240);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Hari bertahan: 5  •  Item dibuat: ' + o.crafted + '  •  Ancaman diusir: ' + o.kills, W / 2, 280);
    ctx.fillText('Kayu dikumpul: ' + o.gathered + '  •  Api unggun + pondok sudah berdiri', W / 2, 308);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('Dekati rakit di pantai, tekan E — pulang!', W / 2, 348);
  }
}

function drawTitle(ctx, S) {
  ctx.fillStyle = 'rgba(4,20,32,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('🏝️ PULAU TERAKHIR', W / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Terdampar di pulau tropis. Kumpulkan, buat, bertahan — lalu kabur.', W / 2, 258);
  ctx.font = '18px system-ui, sans-serif';
  const lines = [
    '🌞 Siang: kumpul Kayu, Batu, Buah & Serat — minum di kolam.',
    '🔥 Buat Api Unggun, Obor, Tombak, Pondok — lalu Rakit di Hari 5.',
    '🌙 Malam: babi hutan & ular keluar. Dingin menggerogoti HP jauh dari api.',
    '🌧️ Hujan badai memadamkan api. Kayu untuk api ATAU tombak — pilih!',
    '',
    'WASD / Panah bergerak • Shift lari • E kumpul / minum / nyalakan api',
    'Spasi serang • Q makan • C crafting • M suara',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, 320 + i * 30));
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px system-ui, sans-serif';
  const blink = Math.floor(S.elapsed * 2) % 2 === 0;
  if (blink) ctx.fillText('Tekan ENTER untuk mulai', W / 2, 590);
}

function drawEndScreen(ctx, S, escaped) {
  ctx.fillStyle = 'rgba(4,20,32,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (escaped) {
    ctx.fillStyle = '#7ed957';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('⛵ KABUR! KAMU SELAMAT!', W / 2, 230);
    ctx.fillStyle = '#fff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Rakitmu membelah ombak saat fajar Hari ' + S.time.day + '. Pulau itu tinggal kenangan.', W / 2, 280);
  } else {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('💀 KAMU TIDAK BERTAHAN', W / 2, 230);
    ctx.fillStyle = '#fff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Pulau itu menang di Hari ' + S.time.day + '. Coba lagi — api dan pondok adalah nyawamu.', W / 2, 280);
  }
  ctx.font = '20px system-ui, sans-serif';
  const st = S.stats;
  ctx.fillText('Hari bertahan: ' + S.time.day + '   •   Dikumpulkan: ' + st.gathered + '   •   Dibuat: ' + st.crafted + '   •   Ancaman dikalahkan: ' + st.kills, W / 2, 350);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Tekan R untuk main lagi', W / 2, 430);
}
