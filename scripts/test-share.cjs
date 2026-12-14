const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const { code } = babel.transformSync(fs.readFileSync('constants/share.js', 'utf8'), {
  configFile: false, babelrc: false, plugins: ['@babel/plugin-transform-modules-commonjs'],
});
const share = {};
vm.runInNewContext(code, { exports: share, require: (name) => {
  if (name === './site') return { SITE_URL: 'https://guiribeiro118-biblia-quiz.expo.app' };
  throw Error(`Unexpected dependency: ${name}`);
} });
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

const { buildSoloShareText, buildGroupShareText, groupHeadline } = share;

assert.equal(buildSoloShareText({ hits: 8, total: 10 }), [
  'Duelo Bíblico 📖',
  'Acertei 8 de 10 perguntas bíblicas.',
  '',
  'Quanto você acerta? Baixe grátis e jogue:',
  DOWNLOAD_URL,
].join('\n'));
assert.ok(buildSoloShareText({ hits: 5, total: 5 }).includes('Gabaritei 5 de 5'));

const ranking = [
  { name: 'Time Azul', score: 120 },
  { name: 'Vovó', score: 90 },
  { name: 'Pedro', score: 40 },
  { name: 'Ana', score: 10 },
];
assert.equal(buildGroupShareText({ ranking }), [
  '🏆 Time Azul venceu o Duelo Bíblico!',
  '',
  '🥇 Time Azul — 120 pts',
  '🥈 Vovó — 90 pts',
  '🥉 Pedro — 40 pts',
  '4º Ana — 10 pts',
  '',
  'Quiz bíblico para jogar em família, grátis:',
  DOWNLOAD_URL,
].join('\n'));
const tied = [{ name: 'A', score: 50 }, { name: 'B', score: 50 }];
assert.ok(buildGroupShareText({ ranking: tied }).startsWith('🤝 Deu empate'));
assert.deepEqual([...groupHeadline(ranking)], ['Time Azul', 'venceu o duelo!']);
assert.deepEqual([...groupHeadline(tied)], ['Deu empate', 'no duelo!']);

console.log('share solo/grupo: ok');

assert.deepEqual([...share.rankPositions([{ score: 50 }, { score: 50 }, { score: 30 }, { score: 10 }])], [0, 0, 2, 3]);
const tiedText = buildGroupShareText({ ranking: [{ name: 'Pai', score: 50 }, { name: 'Mãe', score: 50 }, { name: 'Bia', score: 30 }] });
assert.ok(tiedText.includes('🥇 Pai — 50 pts\n🥇 Mãe — 50 pts\n🥉 Bia — 30 pts'), 'Ties share the position');
console.log('share empate: ok');
