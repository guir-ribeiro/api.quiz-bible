const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

function load(file, dependencies = {}) {
  const { code } = babel.transformSync(fs.readFileSync(file, 'utf8'), {
    configFile: false, babelrc: false, plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  const exports = {};
  vm.runInNewContext(code, { exports, require: (name) => {
    if (!(name in dependencies)) throw Error(`Unexpected dependency: ${name}`);
    return dependencies[name];
  } });
  return exports;
}
const { applyDailyCompletion, applyGame, applyPlayedDay, EMPTY_PROGRESS, getDisplayStreak, getPointsToday, hasPlayedToday, isDailyDone } = load('constants/progress.js', {
  '@react-native-async-storage/async-storage': {}, './dailyChallenge': {
    getDayKey: () => 20260929,
    dayKeyToDate: (k) => { const s = String(k); return new Date(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8))); },
  },
});
const { getAchievements, getJourney } = load('constants/achievements.js');
let progress = applyDailyCompletion(EMPTY_PROGRESS, 20260928, { hits: 3, score: 70 });
assert.equal(progress.totalDailies, 1);
assert.equal(progress.currentStreak, 1);
assert.equal(getAchievements(progress).find((a) => a.id === 'first').unlocked, true);
progress = applyDailyCompletion(progress, 20260928, { hits: 5, score: 120 });
assert.equal(progress.totalDailies, 1, 'Replay must not create another completed day');
assert.equal(progress.currentStreak, 1);
assert.equal(getAchievements(progress).find((a) => a.id === 'perfect').unlocked, true);
progress = applyDailyCompletion(progress, 20260929, { hits: 1, score: 10 });
progress = applyDailyCompletion(progress, 20260930, { hits: 2, score: 30 });
assert.equal(progress.currentStreak, 3);
assert.equal(getAchievements(progress).find((a) => a.id === 'streak').unlocked, true);
assert.equal(getDisplayStreak(progress, 20261002), 0);
progress = applyDailyCompletion(progress, 20261002, { hits: 0, score: 0 });
assert.equal(progress.currentStreak, 1);
assert.equal(progress.bestStreak, 3);
assert.equal(progress.bestScore, 120);
assert.equal(getAchievements(progress).find((a) => a.id === 'streak').unlocked, true, 'Earned achievements survive a streak break');
// Partida livre mantém a sequência, mas não conclui o Desafio do Dia.
let mixed = applyDailyCompletion(EMPTY_PROGRESS, 20261010, { hits: 2, score: 40 });
mixed = applyPlayedDay(mixed, 20261011);
assert.equal(mixed.currentStreak, 2, 'Free game on the next day keeps the streak');
assert.equal(mixed.totalDailies, 1, 'Free game is not a completed daily');
assert.equal(isDailyDone(mixed, 20261011), false);
assert.equal(hasPlayedToday(mixed, 20261011), true);
mixed = applyPlayedDay(mixed, 20261011);
assert.equal(mixed.currentStreak, 2, 'Two free games on the same day count once');
mixed = applyDailyCompletion(mixed, 20261011, { hits: 4, score: 90 });
assert.equal(mixed.currentStreak, 2, 'Daily after a free game on the same day does not add a day');
assert.equal(mixed.totalDailies, 2);
assert.equal(isDailyDone(mixed, 20261011), true);
mixed = applyPlayedDay(mixed, 20261012);
assert.equal(mixed.currentStreak, 3);
assert.equal(getDisplayStreak(mixed, 20261013), 3, 'Streak still alive the next day');
assert.equal(getDisplayStreak(mixed, 20261014), 0);

// Progresso salvo antes da 1.3.1 não tem lastPlayedKey: o último desafio vale como dia jogado.
const legacy = { currentStreak: 4, bestStreak: 4, lastDailyKey: 20261020, totalDailies: 9, bestHits: 5, bestScore: 100 };
assert.equal(getDisplayStreak(legacy, 20261021), 4);
assert.equal(applyPlayedDay(legacy, 20261021).currentStreak, 5, 'Legacy streak continues with a free game');
assert.equal(applyPlayedDay(legacy, 20261020).currentStreak, 4, 'Legacy: playing again on the daily day adds nothing');

// Meta diária: pontos de todas as partidas do dia; zera no dia seguinte.
let game = applyGame(EMPTY_PROGRESS, 20261101, { points: 30 }); // partida curta: só pontos
assert.equal(game.currentStreak, 0, 'Short free game does not count for the streak');
assert.equal(getPointsToday(game, 20261101), 30);
game = applyGame(game, 20261101, { countsForStreak: true, points: 25 });
assert.equal(game.currentStreak, 1);
assert.equal(getPointsToday(game, 20261101), 55);
game = applyGame(game, 20261101, { daily: true, hits: 4, score: 80, points: 80 });
assert.equal(game.totalDailies, 1);
assert.equal(game.bestScore, 80);
assert.equal(game.currentStreak, 1, 'Daily on the same day adds no streak day');
assert.equal(getPointsToday(game, 20261101), 135);
assert.equal(getPointsToday(game, 20261102), 0, 'Daily points reset on a new day');
game = applyGame(game, 20261102, { points: 10 });
assert.equal(getPointsToday(game, 20261102), 10);
assert.equal(game.totalPoints, 145);
assert.equal(applyGame(game, 20261102, { points: -5 }).totalPoints, 145, 'Negative points are ignored');

for (const completed of [0, 1, 3, 7, 14, 29, 30, 60]) {
  const journey = getJourney({ totalDailies: completed });
  assert.ok(journey.target > completed, 'Next journey milestone must be ahead');
}
assert.equal(getAchievements(EMPTY_PROGRESS).some((a) => a.unlocked), false);
console.log('Progress checks passed: first completion, replay, perfect score, streak, reset, free games, legacy data, daily points, persistent achievements, milestones.');

const { isNewerVersion, getPendingUpdate } = load('constants/appUpdate.js');
assert.equal(isNewerVersion('1.3.0', '1.2.0'), true);
assert.equal(isNewerVersion('1.10.0', '1.9.9'), true, 'Numeric, not string, comparison');
assert.equal(isNewerVersion('1.2.0', '1.2.0'), false);
assert.equal(isNewerVersion('1.2', '1.2.0'), false);
assert.equal(isNewerVersion('1.1.9', '1.2.0'), false);
assert.equal(isNewerVersion('abc', '1.2.0'), false);
const manifest = { ios: { latest: '1.3.0' }, android: { latest: '1.2.0' } };
assert.equal(getPendingUpdate(manifest, 'ios', '1.2.0', null), '1.3.0');
assert.equal(getPendingUpdate(manifest, 'ios', '1.2.0', '1.3.0'), null, 'Dismissed version is not offered again');
assert.equal(getPendingUpdate(manifest, 'android', '1.2.0', null), null);
assert.equal(getPendingUpdate({}, 'ios', '1.2.0', null), null);
console.log('appUpdate ok');
