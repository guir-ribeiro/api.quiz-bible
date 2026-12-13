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
const { applyDailyCompletion, EMPTY_PROGRESS, getDisplayStreak } = load('constants/progress.js', {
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
for (const completed of [0, 1, 3, 7, 14, 29, 30, 60]) {
  const journey = getJourney({ totalDailies: completed });
  assert.ok(journey.target > completed, 'Next journey milestone must be ahead');
}
assert.equal(getAchievements(EMPTY_PROGRESS).some((a) => a.unlocked), false);
console.log('Progress checks passed: first completion, replay, perfect score, streak, reset, persistent achievements, milestones.');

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
