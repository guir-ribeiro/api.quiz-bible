const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const { code } = babel.transformSync(fs.readFileSync('constants/share.js', 'utf8'), {
  configFile: false, babelrc: false, plugins: ['@babel/plugin-transform-modules-commonjs'],
});
const share = {};
vm.runInNewContext(code, { exports: share });
const { buildDailyShareText, formatDayKey, parseResults, DOWNLOAD_URL } = share;

assert.equal(formatDayKey(20261213), '13/12');
assert.equal(formatDayKey('20260105'), '05/01');
assert.equal(formatDayKey(undefined), '');

assert.deepEqual([...parseResults('10110')], [true, false, true, true, false]);
assert.deepEqual([...parseResults('')], []);
assert.deepEqual([...parseResults('12')], [], 'Rejects anything but 0/1');
assert.deepEqual([...parseResults(undefined)], []);

const text = buildDailyShareText({ dayKey: 20261213, results: [true, true, false, true, true], streak: 5 });
assert.equal(text, [
  'Duelo Bíblico · Desafio do Dia 13/12',
  '🟩🟩🟥🟩🟩 4/5',
  '🔥 5 dias seguidos',
  '',
  'Hoje as perguntas são as mesmas para todo mundo. Consegue fazer melhor?',
  DOWNLOAD_URL,
].join('\n'));

const firstDay = buildDailyShareText({ dayKey: 20261213, results: [false, false], streak: 1 });
assert.ok(!firstDay.includes('🔥'), 'A one-day streak is not worth bragging about');
assert.ok(firstDay.includes('🟥🟥 0/2'));

const noDay = buildDailyShareText({ results: [true] });
assert.ok(noDay.startsWith('Duelo Bíblico · Desafio do Dia\n'));

console.log('share: ok');
