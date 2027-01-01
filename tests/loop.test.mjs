// Uji logika loop kota: build -> tunggu -> kuis -> koin. Hanya modul murni (tanpa DOM / three.js).
// Jalankan: node --test tests/
// Ini BUKAN uji di HP. Uji di HP dilakukan user setelah deploy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  findDef, isUnlocked, placeBuilding, tickBuildings, remainingMs, canStartQuiz, speedUp,
} from '../src/game/build-state.js';
import { createEconomy, MAX_OFFLINE_MINUTES } from '../src/game/economy.js';
import { createGridLogic, tileFromWorld, tileCenter } from '../src/game/grid-logic.js';
import {
  recordAnswer, activeRecallShare, problemWords, LOG_LIMIT,
} from '../src/game/learning-log.js';
import {
  pickQuizWords, quizBoost, secondsPerCorrect, isGuess, checkAnswer, capCut,
} from '../src/game/quiz-logic.js';

const here = dirname(fileURLToPath(import.meta.url));
const DEFS = JSON.parse(readFileSync(join(here, '../src/data/buildings.json'), 'utf8')).buildings;
const VOCAB = JSON.parse(readFileSync(join(here, '../src/data/vocab/market.json'), 'utf8')).words;
const DAY = 86400000;
const T0 = 1700000000000;

const rumah = findDef(DEFS, 'rumah');
const pasar = findDef(DEFS, 'pasar');
const sekolah = findDef(DEFS, 'sekolah');

function freshProgress() {
  return { coins: 0, population: 0, buildings: [], lastTickAt: null, log: [], wordStats: {} };
}

test('bangunan selesai setelah buildSeconds, lalu pasar terbuka', () => {
  const list = [];
  assert.equal(isUnlocked(pasar, list), false);
  const e = placeBuilding(list, rumah, { c: 0, r: 0 }, T0);
  assert.equal(remainingMs(e, T0), 30000);
  assert.deepEqual(tickBuildings(list, T0 + 29999), []);
  const done = tickBuildings(list, T0 + 30000);
  assert.equal(done.length, 1);
  assert.equal(e.done, true);
  assert.equal(isUnlocked(pasar, list), true);
});

test('koin hanya dari bangunan selesai, dan dihitung per menit', () => {
  const p = freshProgress();
  const eco = createEconomy(p, DEFS);
  eco.tick(T0); // inisialisasi
  const e = placeBuilding(p.buildings, pasar, { c: 2, r: 2 }, T0);
  assert.equal(eco.tick(T0 + 60000), 0, 'bangunan belum selesai tidak menghasilkan');
  tickBuildings(p.buildings, e.doneAt);
  const gained = eco.tick(e.doneAt + 60000);
  assert.equal(gained, 10);
  assert.equal(p.coins, 10);
});

test('hasil saat game ditutup dibatasi MAX_OFFLINE_MINUTES', () => {
  const p = freshProgress();
  const e = placeBuilding(p.buildings, pasar, { c: 0, r: 0 }, T0);
  e.done = true;
  p.lastTickAt = T0;
  const eco = createEconomy(p, DEFS);
  eco.tick(T0 + 10 * DAY);
  assert.equal(p.coins, 10 * MAX_OFFLINE_MINUTES);
});

test('spend menolak jika koin kurang, dan memotong jika cukup', () => {
  const p = freshProgress();
  p.coins = 60;
  const eco = createEconomy(p, DEFS);
  assert.equal(eco.spend(100), false);
  assert.equal(p.coins, 60);
  assert.equal(eco.spend(50), true);
  assert.equal(p.coins, 10);
});

test('kuis sekali per siklus, hanya saat masih dibangun, dan memangkas timer', () => {
  const list = [];
  const e = placeBuilding(list, pasar, { c: 0, r: 0 }, T0);
  assert.equal(canStartQuiz(e, T0), true);
  e.quizUsed = true;
  assert.equal(canStartQuiz(e, T0), false);

  e.quizUsed = false;
  const before = e.doneAt;
  const cut = speedUp(e, 10000, T0);
  assert.equal(cut, 10000);
  assert.equal(e.doneAt, before - 10000);
});

test('speedUp tidak melewati sisa waktu; bangunan selesai di tick berikutnya', () => {
  const list = [];
  const e = placeBuilding(list, rumah, { c: 0, r: 0 }, T0);
  const cut = speedUp(e, 999999, T0);
  assert.equal(cut, 30000);
  assert.equal(remainingMs(e, T0), 0);
  assert.equal(tickBuildings(list, T0).length, 1);
});

test('Sekolah yang selesai memperbesar pemangkasan kuis', () => {
  const list = [];
  assert.equal(quizBoost(list, DEFS), 1);
  const s = placeBuilding(list, sekolah, { c: 0, r: 0 }, T0);
  s.done = true;
  assert.equal(quizBoost(list, DEFS), 1.25);
  assert.equal(secondsPerCorrect(pasar, quizBoost(list, DEFS)), pasar.quizSecondsPerCorrect * 1.25);
});

test('grid: occupy menolak tile terisi, dan koordinat dunia bolak-balik', () => {
  const g = createGridLogic(12);
  assert.equal(g.occupy(3, 4, 'a'), true);
  assert.equal(g.occupy(3, 4, 'b'), false);
  assert.equal(g.occupiedBy(3, 4), 'a');
  assert.equal(g.free(3, 4), true);
  assert.equal(g.isFree(3, 4), true);
  assert.equal(g.isFree(12, 0), false);

  assert.deepEqual(tileCenter(0, 0), { x: -11, z: -11 });
  assert.deepEqual(tileFromWorld(-11, -11), { c: 0, r: 0 });
  assert.equal(tileFromWorld(12.5, 0), null);
  for (let c = 0; c < 12; c++) {
    for (let r = 0; r < 12; r++) {
      const p = tileCenter(c, r);
      assert.deepEqual(tileFromWorld(p.x, p.z), { c, r });
    }
  }
});

test('pickQuizWords mendahulukan kata bermasalah, tanpa duplikat, 3 soal', () => {
  const problem = new Set([VOCAB[7].en]);
  let seed = 42;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const picked = pickQuizWords(VOCAB, problem, rng);
  assert.equal(picked.length, 3);
  assert.equal(picked[0].en, VOCAB[7].en);
  assert.equal(new Set(picked.map((w) => w.en)).size, 3);
});

test('tebakan (isian < 1,5 dtk) ditandai guess dan tidak masuk wordStats', () => {
  const p = freshProgress();
  assert.equal(isGuess(1499), true);
  assert.equal(isGuess(1500), false);
  recordAnswer(p, { word: 'apple', topic: 'market', mode: 'fill', type: 'recall', correct: true, ms: 500 }, T0);
  assert.equal(p.log[0].guess, true);
  assert.equal(p.wordStats.apple, undefined);
});

test('mastered: 3 benar berturut-turut di hari berbeda; benar di hari sama tidak menambah streak', () => {
  const p = freshProgress();
  const ans = (t, correct = true) =>
    recordAnswer(p, { word: 'bread', topic: 'market', mode: 'fill', type: 'recall', correct, ms: 4000 }, t);
  ans(T0);
  ans(T0 + 1000);
  assert.equal(p.wordStats.bread.streakCorrect, 1);
  ans(T0 + DAY);
  ans(T0 + 2 * DAY);
  assert.equal(p.wordStats.bread.streakCorrect, 3);
  assert.equal(p.wordStats.bread.mastered, true);
  ans(T0 + 3 * DAY, false);
  assert.equal(p.wordStats.bread.streakCorrect, 0);
  assert.equal(p.wordStats.bread.mastered, false);
});

test('metrik D dan G dihitung dari log 7 hari terakhir', () => {
  const p = freshProgress();
  const rec = (word, mode, correct, t) =>
    recordAnswer(p, { word, topic: 'market', mode, type: 'recall', correct, ms: 4000 }, t);
  rec('egg', 'fill', false, T0);
  rec('egg', 'fill', false, T0 + 1);
  rec('egg', 'fill', false, T0 + 2);
  rec('milk', 'fill', true, T0 + 3);
  rec('rice', 'match', true, T0 + 4);
  rec('fish', 'fill', true, T0 - 30 * DAY);
  // 5 jawaban dalam 7 hari (tanpa tebakan): 4 isian, 1 pilihan cocok -> 0,8. Jawaban 30 hari lalu diabaikan.
  assert.equal(activeRecallShare(p.log, T0 + 5), 0.8);
  assert.deepEqual(problemWords(p.log, T0 + 5), ['egg']);
  assert.deepEqual(problemWords(p.log, T0 + 30 * DAY), []);
});

test('log dibatasi 500 entri terakhir', () => {
  const p = freshProgress();
  for (let i = 0; i < LOG_LIMIT + 100; i++) {
    recordAnswer(p, { word: 'salt', topic: 'market', mode: 'fill', type: 'recall', correct: true, ms: 4000 }, T0 + i);
  }
  assert.equal(p.log.length, LOG_LIMIT);
  assert.equal(p.log[0].t, T0 + 100);
});

test('loop penuh: rumah selesai -> pasar terbuka -> kuis -> koin', () => {
  const p = freshProgress();
  const eco = createEconomy(p, DEFS);
  eco.tick(T0);

  // 1. Bangun rumah dengan koin awal
  p.coins = 200;
  assert.equal(eco.spend(rumah.cost), true);
  const house = placeBuilding(p.buildings, rumah, { c: 5, r: 5 }, T0);
  tickBuildings(p.buildings, house.doneAt);
  assert.equal(isUnlocked(pasar, p.buildings), true);

  // 2. Bangun pasar, kuis 3 soal, semua benar (tidak dibawah 1,5 dtk)
  assert.equal(eco.spend(pasar.cost), true);
  const market = placeBuilding(p.buildings, pasar, { c: 6, r: 5 }, house.doneAt);
  const remainingBefore = remainingMs(market, house.doneAt);
  assert.equal(canStartQuiz(market, house.doneAt), true);
  market.quizUsed = true;
  const boost = quizBoost(p.buildings, DEFS);
  const correct = 3;
  speedUp(market, correct * secondsPerCorrect(pasar, boost) * 1000, house.doneAt);
  assert.ok(remainingMs(market, house.doneAt) < remainingBefore);

  // 3. Tunggu sampai pasar selesai, lalu koin mengalir
  tickBuildings(p.buildings, market.doneAt);
  assert.equal(market.done, true);
  const t1 = market.doneAt;
  eco.tick(t1);
  const gained = eco.tick(t1 + 60000);
  assert.equal(gained, pasar.production.coinsPerMinute + rumah.production.coinsPerMinute);
  assert.equal(eco.population(), rumah.production.population);
});

test('checkAnswer mengabaikan huruf besar dan spasi berlebih', () => {
  assert.equal(checkAnswer('  Apple ', 'apple'), true);
  assert.equal(checkAnswer('apples', 'apple'), false);
});

test('kuis tidak menghabiskan seluruh waktu bangun: maksimal setengah', () => {
  // Rumah 30 dtk, 3 jawaban x 15 dtk = 45 dtk -> dibatasi 15 dtk
  assert.equal(capCut(45000, rumah.buildSeconds), 15000);
  // Pasar 60 dtk, 3 x 20 dtk = 60 dtk -> dibatasi 30 dtk
  assert.equal(capCut(60000, pasar.buildSeconds), 30000);
  // Di bawah batas: tidak diubah
  assert.equal(capCut(5000, sekolah.buildSeconds), 5000);
});
