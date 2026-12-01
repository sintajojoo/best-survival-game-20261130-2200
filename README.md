[![Bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/sintajojoo/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/sintajojoo/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# 🏝️ Pulau Terakhir — Game Survival

Terdampar di pulau tropis. Kumpulkan kayu, batu, buah dan serat di siang hari,
buat api unggun, obor, tombak dan pondok — lalu bangun rakit dan kabur di Hari 5.
Malam hari babi hutan dan ular keluar, dingin menggerogoti HP jauh dari api,
dan hujan badai bisa memadamkan apimu.

## Cara main

- **WASD / Panah** bergerak, **Shift** lari, **E** kumpul / minum / nyalakan api
- **Spasi** (atau klik) menyerang, **Q** makan, **C** menu crafting, **1–5** membuat resep
- **M** suara, **R** main lagi setelah kalah/menang

## Aturan bertahan hidup

- HP, Lapar, Haus dan Stamina turun seiring waktu — makan buah/daging, minum di kolam.
- Malam dingin: tetap dekat api unggun, obor, atau pondok.
- Kayu diperebutkan: untuk api **atau** tombak, untuk pondok **atau** rakit.
- Rakit terbuka Hari 5: 20 Kayu + 6 Serat, lalu tekan E di pantai untuk berlayar.

## Pengembangan

Game 2D canvas murni, tanpa aset eksternal — semua art digambar di canvas,
semua suara disintesis WebAudio. Source terpecah per tugas (`game/src/`):

| File | Tugas |
|---|---|
| `rng.js` | angka acak berseed (pulau + screenshot deterministik) |
| `island.js` | bentuk pulau, terrain, node yang bisa dikumpul |
| `daynight.js` | jam, siang/malam, gelap & warna langit |
| `weather.js` | cerah/berawan/hujan/badai |
| `player.js` | gerak, stamina, kumpul, makan, serang, drain |
| `creatures.js` | AI babi hutan & ular, ancaman malam |
| `crafting.js` | lima resep + trade-off resource |
| `render.js` | semua gambar: laut, pulau, bangunan, malam |
| `hud.js` | bar survival, inventory, crafting, layar akhir |
| `audio.js` | synth WebAudio |
| `input.js` | keyboard + mouse |
| `shots.js` | staging screenshot deterministik (`?shot=`) |
| `main.js` | loop game |

Screenshot: `node serve.ts` lalu buka `http://localhost:8080/?shot=cover`
(`cover`, `night`, `craft`, `dawn`). Tangkapan diambil dengan Playwright.

## Lisensi

MIT — lihat `LICENSE`.
