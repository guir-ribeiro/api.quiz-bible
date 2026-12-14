const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const { code } = babel.transformSync(fs.readFileSync('constants/reviewPrompt.js', 'utf8'), {
  configFile: false, babelrc: false, plugins: ['@babel/plugin-transform-modules-commonjs'],
});
const review = {};
vm.runInNewContext(code, { exports: review });
const { isGoodResult, shouldAskForReview } = review;
const DAY = 24 * 60 * 60 * 1000;
const now = 1000 * DAY;

assert.equal(isGoodResult({ isSolo: true, hits: 7, total: 10 }), true);
assert.equal(isGoodResult({ isSolo: true, hits: 6, total: 10 }), false);
assert.equal(isGoodResult({ isSolo: true, hits: 0, total: 0 }), false);
assert.equal(isGoodResult({ isSolo: false, hits: 0, total: 10 }), true);

assert.equal(shouldAskForReview({ gamesFinished: 2, lastAskedAt: null }, true, now), false, 'Too early');
assert.equal(shouldAskForReview({ gamesFinished: 3, lastAskedAt: null }, true, now), true);
assert.equal(shouldAskForReview({ gamesFinished: 3, lastAskedAt: null }, false, now), false, 'Bad moment');
assert.equal(shouldAskForReview({ gamesFinished: 9, lastAskedAt: now - 59 * DAY }, true, now), false, 'Asked recently');
assert.equal(shouldAskForReview({ gamesFinished: 9, lastAskedAt: now - 60 * DAY }, true, now), true);

console.log('review: ok');
