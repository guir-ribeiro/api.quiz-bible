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
const { shuffle, shuffleOptions, seededRandom } = random;

// shuffle: mesma coleção, sem alterar a original, determinístico com semente
const items = [1, 2, 3, 4, 5, 6];
const shuffled = shuffle(items, seededRandom(42));
assert.deepEqual([...shuffled].sort(), items);
assert.deepEqual(items, [1, 2, 3, 4, 5, 6], 'shuffle must not mutate its input');
assert.deepEqual([...shuffle(items, seededRandom(42))], [...shuffled]);

// shuffleOptions: a resposta certa continua sendo o mesmo texto
const q = { question: 'Profissão de Lucas?', options: ['Carpinteiro', 'Médico', 'Pescador', 'Cobrador'], correct: 1 };
for (let seed = 1; seed < 50; seed++) {
  const s = shuffleOptions(q, seededRandom(seed));
  assert.equal(s.options[s.correct], 'Médico');
  assert.deepEqual([...s.options].sort(), [...q.options].sort());
}
assert.equal(q.correct, 1, 'shuffleOptions must not mutate its input');

// Verdadeiro ou falso não embaralha: "Verdadeiro" fica sempre à esquerda.
const tf = { type: 'tf', question: 'Davi era pastor.', options: ['Verdadeiro', 'Falso'], correct: 0 };
assert.equal(shuffleOptions(tf, seededRandom(3)), tf);

// Coloque em ordem: nunca já vem na ordem certa, e answerOrder a reconstrói.
const types = load('constants/questionTypes.js');
const order = { type: 'order', question: 'Ordene', options: ['Abraão', 'Isaque', 'Jacó', 'José'] };
for (let seed = 1; seed < 200; seed++) {
  const s = shuffleOptions(order, seededRandom(seed));
  assert.notDeepEqual([...s.options], order.options, `seed ${seed}: came already in order`);
  assert.deepEqual([...types.orderedOptions(s)], order.options);
  assert.ok(types.isRightOrder(s, [...s.answerOrder]));
  assert.ok(!types.isRightOrder(s, [...s.answerOrder].reverse()));
  assert.ok(!types.isRightOrder(s, s.answerOrder.slice(0, 3)));
}
assert.equal(types.answerText({ ...order, answerOrder: [0, 1, 2, 3] }), 'Abraão → Isaque → Jacó → José');
assert.equal(types.secondsFor(order), 30);
assert.equal(types.secondsFor(q), 20);

// Desafio do Dia: mesma seleção das versões anteriores, alternativas estáveis
const questionsModule = load('app/questions.js');
const daily = load('constants/dailyChallenge.js', { '../app/questions': questionsModule, './random': random });
const baseline = JSON.parse(fs.readFileSync('scripts/fixtures/daily-baseline.json', 'utf8'));
for (const [key, expected] of Object.entries(baseline)) {
  const date = daily.dayKeyToDate(key);
  assert.equal(daily.getDayKey(date), Number(key));
  const picked = daily.getDailyQuestions(date);
  assert.deepEqual([...picked.map((x) => x.question)], expected, `Daily selection changed for ${key}`);
  assert.equal(JSON.stringify(daily.getDailyQuestions(date)), JSON.stringify(picked), 'Same day must give the same option order');
  for (const p of picked) {
    const original = questionsModule.questions.find((x) => x.question === p.question);
    assert.equal(p.options[p.correct], original.options[original.correct]);
  }
}
assert.equal(daily.isDayKey('20261213'), true);
assert.equal(daily.isDayKey('2026-12-13'), false);
assert.equal(daily.isDayKey(undefined), false);

// Com as alternativas embaralhadas, nenhuma letra concentra as respostas
// (só formatos de 4 alternativas: V/F não embaralha, ordenar não tem letra).
const lettered = questionsModule.questions.filter((x) => x.type !== 'tf' && x.type !== 'order');
const counts = [0, 0, 0, 0];
const rand = seededRandom(7);
for (const question of lettered) counts[shuffleOptions(question, rand).correct]++;
const share = counts.map((n) => n / lettered.length);
assert.ok(share.every((x) => x > 0.2 && x < 0.3), `Unbalanced answer letters: ${share}`);

console.log('random: ok', counts);
