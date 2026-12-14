// Valida a estrutura do banco de perguntas (app/questions.js).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

function load(file, dependencies = {}) {
  const { code } = babel.transformSync(fs.readFileSync(file, 'utf8'), {
    configFile: false, babelrc: false, plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  const exports = {};
  vm.runInNewContext(code, { exports, require: (name) => dependencies[name] });
  return exports;
}

const { questions } = load('app/questions.js');
const { TOPICS, ALL_TOPICS, filterQuestions } = load('constants/topics.js');
const topicKeys = new Set(TOPICS.map((t) => t.key).filter((k) => k !== ALL_TOPICS));
const levels = new Set(['easy', 'medium', 'hard']);
const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const types = new Set(['tf', 'quote', 'complete', 'order']);

function checkFormat(q, where) {
  assert.ok(q.type === undefined || types.has(q.type), `${where}: type ${q.type}`);
  if (q.type === 'tf') {
    assert.deepEqual([...q.options], ['Verdadeiro', 'Falso'], `${where}: tf options`);
    assert.ok(q.correct === 0 || q.correct === 1, `${where}: tf correct`);
    assert.ok(q.question.endsWith('.'), `${where}: tf is a statement`);
    return;
  }
  assert.equal(q.options.length, 4, `${where}: 4 options`);
  assert.equal(new Set(q.options.map(norm)).size, 4, `${where}: repeated option`);
  if (q.type === 'order') {
    assert.equal(q.correct, undefined, `${where}: order has no correct`);
    return;
  }
  assert.ok(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < 4, `${where}: correct`);
  if (q.type === 'quote') assert.ok(q.quote?.length > 10 && !/[“”"]/.test(q.quote), `${where}: quote`);
  if (q.type === 'complete') assert.equal(q.verse?.split('___').length, 2, `${where}: one blank`);
  if (q.type === 'quote' || q.type === 'complete') assert.ok(q.ref, `${where}: ref`);
}

const ids = new Set();
const texts = new Map();
for (const q of questions) {
  const where = `id ${q.id}`;
  assert.ok(Number.isInteger(q.id) && q.id > 0, `${where}: id`);
  assert.ok(!ids.has(q.id), `${where}: repeated id`);
  ids.add(q.id);
  assert.ok(typeof q.question === 'string' && q.question.length >= 8, `${where}: question`);
  checkFormat(q, where);
  assert.ok(levels.has(q.difficulty), `${where}: difficulty`);
  assert.ok(topicKeys.has(q.topic), `${where}: topic ${q.topic}`);
  // Nos formatos com enunciado fixo, o que identifica a pergunta é o conteúdo.
  const key = norm(q.quote ?? q.verse ?? (q.type === 'order' ? q.options.join('|') : q.question));
  assert.ok(!texts.has(key), `${where}: same question as id ${texts.get(key)}`);
  texts.set(key, q.id);
}

// Todo tema precisa render pelo menos uma partida curta em cada nível.
const MIN_PER_CELL = 5;
for (const topic of topicKeys) for (const difficulty of levels) {
  const n = filterQuestions(questions, { topic, difficulty }).length;
  assert.ok(n >= MIN_PER_CELL, `${topic}/${difficulty}: only ${n} questions`);
}
assert.equal(filterQuestions(questions, { difficulty: 'easy' }).length, questions.filter((q) => q.difficulty === 'easy').length);

console.log(`questions: ok (${questions.length})`);
