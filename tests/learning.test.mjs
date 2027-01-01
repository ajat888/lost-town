// Uji kuis transfer, metrik C, dan ringkasan laporan. Hanya modul murni.
// Jalankan: node --test tests/learning.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { questionType, blankSentence } from '../src/game/quiz-logic.js';
import { transferGap, summarize } from '../src/game/learning-log.js';

const here = dirname(fileURLToPath(import.meta.url));
const load = (f) => JSON.parse(readFileSync(join(here, '../src/data/vocab', f), 'utf8')).words;
const ALL = [...load('market.json'), ...load('daily.json'), ...load('verbs.json')];
const DAY = 86400000;
const NOW = 1700000000000;

test('setiap kata punya kalimat kedua dengan tepat satu kata target', () => {
  assert.equal(ALL.length, 60);
  for (const w of ALL) {
    assert.ok(w.example2, `${w.en} belum punya example2`);
    assert.notEqual(blankSentence(w.example2, w.en), null, `${w.en} tidak tepat sekali di example2`);
  }
});

test('kalimat kedua tidak sama dengan kalimat contoh pertama', () => {
  for (const w of ALL) assert.notEqual(w.example2, w.example, `${w.en} sama dengan example`);
});

test('soal ganjil (indeks 1) adalah transfer, lainnya ingat', () => {
  assert.equal(questionType(0), 'recall');
  assert.equal(questionType(1), 'transfer');
  assert.equal(questionType(2), 'recall');
});

test('blankSentence mengganti kata dengan ___ dan menolak jika tidak pas', () => {
  assert.equal(blankSentence('I buy an apple.', 'apple'), 'I buy an ___.');
  assert.equal(blankSentence('Apple pie is sweet.', 'apple'), '___ pie is sweet.');
  assert.equal(blankSentence('No match here.', 'apple'), null);
  assert.equal(blankSentence('apple and apple', 'apple'), null);
});

function rec(word, type, correct, t = NOW) {
  return { t, word, topic: 'market', mode: 'fill', type, correct, ms: 4000, guess: false };
}

test('metrik C: selisih ingat vs transfer dihitung per kata', () => {
  // kata A: ingat 2/2 benar, transfer 1/2 benar -> selisih 0,5
  // kata B: ingat 1/1, transfer 1/1 -> selisih 0
  const log = [
    rec('a', 'recall', true), rec('a', 'recall', true),
    rec('a', 'transfer', true), rec('a', 'transfer', false),
    rec('b', 'recall', true), rec('b', 'transfer', true),
  ];
  assert.equal(transferGap(log, NOW), 0.25);
});

test('metrik C kosong jika belum ada kata yang punya kedua jenis soal', () => {
  assert.equal(transferGap([rec('a', 'recall', true)], NOW), null);
});

test('metrik C mengabaikan tebakan dan jawaban di luar 7 hari', () => {
  const log = [
    { ...rec('a', 'recall', true), guess: true },
    rec('a', 'transfer', false, NOW - 30 * DAY),
    rec('a', 'recall', true),
    rec('a', 'transfer', true),
  ];
  assert.equal(transferGap(log, NOW), 0);
});

test('summarize menghitung jawaban, akurasi, dan kata bermasalah 7 hari', () => {
  const log = [
    rec('egg', 'recall', false), rec('egg', 'recall', false), rec('egg', 'transfer', false),
    rec('milk', 'recall', true),
    { ...rec('fish', 'recall', true), guess: true },
  ];
  const s = summarize(log, NOW);
  assert.equal(s.answers, 4);
  assert.equal(s.accuracy, 0.25);
  assert.deepEqual(s.problemWords, ['egg']);
});
