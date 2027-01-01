// Simulasi keseimbangan: kapan pemain bisa membuka tiap bangunan jika selalu membangun begitu mampu.
// Memakai modul asli (build-state, economy, quiz-logic). Angka biaya & waktu masih usulan.
// Jalankan: node --test tests/balance.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { findDef, isUnlocked, placeBuilding, tickBuildings, speedUp } from '../src/game/build-state.js';
import { createEconomy } from '../src/game/economy.js';
import { capCut, quizBoost, secondsPerCorrect } from '../src/game/quiz-logic.js';
import { STARTER_COINS } from '../src/game/progress.js';

const here = dirname(fileURLToPath(import.meta.url));
const DEFS = JSON.parse(readFileSync(join(here, '../src/data/buildings.json'), 'utf8')).buildings;
const T0 = 1700000000000;
const MIN = 60000;
const ORDER = ['rumah', 'pasar', 'sekolah'];

// withQuiz: pemain menjawab 3 soal benar untuk setiap bangunan, tepat setelah membangunnya.
// Mengembalikan menit ketika tiap bangunan pertama kali ditaruh (dan koin saat itu).
function simulate({ withQuiz, startCoins = STARTER_COINS, stepMs = 5000, maxMin = 240 }) {
  const p = { coins: startCoins, buildings: [], lastTickAt: null, population: 0 };
  const eco = createEconomy(p, DEFS);
  const at = {};
  let now = T0;
  eco.tick(now);
  let next = 0;
  let col = 0;
  while (next < ORDER.length && now - T0 < maxMin * MIN) {
    tickBuildings(p.buildings, now);
    eco.tick(now);
    const def = findDef(DEFS, ORDER[next]);
    if (isUnlocked(def, p.buildings) && eco.canAfford(def.cost)) {
      eco.spend(def.cost);
      const e = placeBuilding(p.buildings, def, { c: col++, r: 0 }, now);
      if (withQuiz) {
        const boost = quizBoost(p.buildings, DEFS);
        speedUp(e, capCut(3 * secondsPerCorrect(def, boost) * 1000, def.buildSeconds), now);
      }
      at[def.id] = { min: +((now - T0) / MIN).toFixed(1), coinsLeft: Math.floor(p.coins) };
      next++;
    }
    now += stepMs;
  }
  return at;
}

test('pemain baru bisa membangun Rumah di menit pertama', () => {
  const at = simulate({ withQuiz: true });
  assert.ok(at.rumah, 'Rumah harus bisa dibangun');
  assert.ok(at.rumah.min < 1, `Rumah baru dibangun di menit ${at.rumah.min}`);
});

test('urutan bangunan terbuka berurutan dan tercapai dalam 60 menit (dengan kuis)', (t) => {
  const at = simulate({ withQuiz: true });
  t.diagnostic(`dengan kuis: ${JSON.stringify(at)}`);
  assert.ok(at.pasar && at.sekolah, 'Pasar dan Sekolah harus tercapai');
  assert.ok(at.sekolah.min <= 60, `Sekolah baru di menit ${at.sekolah.min}`);
});

test('tanpa kuis, Sekolah terbuka lebih lambat (kuis memang mempercepat)', (t) => {
  const withQ = simulate({ withQuiz: true });
  const noQ = simulate({ withQuiz: false });
  t.diagnostic(`tanpa kuis: ${JSON.stringify(noQ)}`);
  assert.ok(noQ.sekolah.min >= withQ.sekolah.min);
});

test('tanpa modal awal, tidak ada bangunan yang bisa dibuka (bukti bug yang diperbaiki)', () => {
  const at = simulate({ withQuiz: true, startCoins: 0, maxMin: 30 });
  assert.equal(at.rumah, undefined);
});
