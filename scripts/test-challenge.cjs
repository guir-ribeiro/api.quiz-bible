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

const random = load('constants/random.js');
const site = load('constants/site.js');
const challenge = load('constants/challenge.js', { './random': random, './site': site });
const { questions: bank } = load('app/questions.js');

// Quem desafia: escolhe perguntas e embaralha com a semente
const picked = [bank[0], bank[400], bank[bank.length - 1]];
const seed = 123456789;
const mine = challenge.arrangeQuestions(picked, seed);
const url = challenge.buildChallengeUrl({ ids: picked.map((q) => q.id), seed, name: ' Maria ', hits: 2, total: 3 });
assert.match(url, /^https:\/\/guiribeiro118-biblia-quiz\.expo\.app\/desafio\?d=[A-Za-z0-9_-]+$/);

// Quem recebe: lê a URL e chega às mesmas perguntas, na mesma ordem de alternativas
const params = Object.fromEntries(new URL(url).searchParams);
const decoded = challenge.decodeChallenge(params, bank);
assert.equal(JSON.stringify(decoded.questions), JSON.stringify(mine));
assert.deepEqual({ ...decoded.challenger }, { name: 'Maria', hits: 2, total: 3 });
for (const q of decoded.questions) {
  const original = bank.find((x) => x.id === q.id);
  assert.equal(q.options[q.correct], original.options[original.correct]);
}

// Nome com acento e emoji, semente no limite e sem placar
const tenIds = bank.slice(0, 10).map((q) => q.id);
const fancy = challenge.buildChallengeUrl({ ids: tenIds, seed: 2 ** 31 - 1, name: 'Rômulo 🙏', hits: 4, total: 10 });
assert.ok(!fancy.includes('%'), 'Accents stay inside the token');
const fancyDecoded = challenge.decodeChallenge(Object.fromEntries(new URL(fancy).searchParams), bank);
assert.deepEqual({ ...fancyDecoded.challenger }, { name: 'Rômulo 🙏', hits: 4, total: 10 });
assert.equal(JSON.stringify(fancyDecoded.questions), JSON.stringify(challenge.arrangeQuestions(bank.slice(0, 10), 2 ** 31 - 1)));
const longName = challenge.decodeChallenge(Object.fromEntries(new URL(challenge.buildChallengeUrl({ ids: tenIds, seed: 1, name: '😀'.repeat(40), hits: 1, total: 10 })).searchParams), bank);
assert.equal(Array.from(longName.challenger.name).length, 32, 'Name is cut by character, not by UTF-16 unit');
const noHits = challenge.decodeChallenge({ d: challenge.encodeChallenge({ ids: tenIds, seed: 7, name: '', hits: undefined, total: 10 }).d }, bank);
assert.equal(noHits.challenger.hits, null);

// Links antigos (1.3.0/1.3.1) continuam abrindo — este veio de um grupo de WhatsApp
const legacy = challenge.decodeChallenge({ q: 'v7.14x.18m.zr.ph.15m.is.13r.1ad.wr', s: 'nub4ho', a: '4', t: '10', n: 'Rômulo' }, bank);
assert.deepEqual({ ...legacy.challenger }, { name: 'Rômulo', hits: 4, total: 10 });
const sameAsToken = challenge.decodeChallenge({ d: challenge.encodeChallenge({ ids: legacy.questions.map((q) => q.id), seed: parseInt('nub4ho', 36), name: 'Rômulo', hits: 4, total: 10 }).d }, bank);
assert.equal(JSON.stringify(sameAsToken.questions), JSON.stringify(legacy.questions));

// Tokens corrompidos
assert.equal(challenge.decodeChallenge({ d: 'x' }, bank), null);
assert.equal(challenge.decodeChallenge({ d: 'AQ' }, bank), null);
assert.equal(challenge.decodeChallenge({ d: url.split('d=')[1].slice(0, 10) }, bank), null, 'Truncated token');
assert.equal(challenge.decodeChallenge({ d: 'abc$' }, bank), null);

// Links quebrados ou de versões antigas não derrubam a tela
assert.equal(challenge.decodeChallenge({}, bank), null);
assert.equal(challenge.decodeChallenge({ q: 'zzzzzz', s: '1' }, bank), null, 'Unknown question id');
assert.equal(challenge.decodeChallenge({ q: '1.2', s: '-1' }, bank), null);
assert.equal(challenge.decodeChallenge({ q: '1;2', s: '1' }, bank), null);
const noScore = challenge.decodeChallenge({ q: '1.2', s: '5', a: '9', t: '2' }, bank);
assert.equal(noScore.challenger.hits, null, 'Impossible score is ignored');
assert.equal(noScore.challenger.name, '');

// Comparação e textos
assert.equal(challenge.compareChallenge({ hits: 8, challengerHits: 7 }), 'won');
assert.equal(challenge.compareChallenge({ hits: 7, challengerHits: 7 }), 'tie');
assert.equal(challenge.compareChallenge({ hits: 6, challengerHits: 7 }), 'lost');
assert.equal(challenge.compareChallenge({ hits: 6, challengerHits: null }), 'unknown');

assert.equal(
  challenge.buildChallengeShareText({ url: 'U', hits: 7, total: 10 }),
  'Duelo Bíblico 📖\nAcertei 7 de 10 perguntas bíblicas.\n\nTe desafio a fazer melhor, com as mesmas perguntas:\nU',
);
assert.equal(
  challenge.buildChallengeReplyText({ challengerName: 'Maria', challengerHits: 7, hits: 8, total: 10, downloadUrl: 'D' }),
  'Maria, aceitei seu desafio no Duelo Bíblico e ganhei: 8 × 7! 😎\n\nQuero revanche! Baixe o app:\nD',
);
assert.match(
  challenge.buildChallengeReplyText({ challengerName: '', challengerHits: null, hits: 5, total: 10, downloadUrl: 'D' }),
  /^Aceitei seu desafio no Duelo Bíblico: fiz 5 de 10\./,
);
assert.equal(challenge.challengeHeadline({ challengerName: '', challengerHits: 7, total: 10 }).title, 'Seu amigo te desafiou!');

console.log('challenge: ok');
