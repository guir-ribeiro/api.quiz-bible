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
const { pickFresh, pickMixed, rememberSeen } = load('constants/freshQuestions.js', {
  '@react-native-async-storage/async-storage': {}, './random': random,
});
const pool = Array.from({ length: 20 }, (_, i) => ({ id: i + 1 }));
const ids = (qs) => [...qs].map((q) => q.id).sort((a, b) => a - b);

// Sem histórico: qualquer seleção do tamanho pedido, sem repetir.
const first = pickFresh(pool, 5, [], random.seededRandom(1));
assert.equal(first.length, 5);
assert.equal(new Set(ids(first)).size, 5);

// Com 15 vistas, as 5 inéditas vêm todas.
const seen = Array.from({ length: 15 }, (_, i) => i + 1);
assert.deepEqual(ids(pickFresh(pool, 5, seen, random.seededRandom(2))), [16, 17, 18, 19, 20]);

// Faltando inéditas, completa com as vistas há mais tempo (início da lista).
assert.deepEqual(ids(pickFresh(pool, 7, seen, random.seededRandom(3))), [1, 2, 16, 17, 18, 19, 20]);

// Pedir mais do que o pool devolve o pool inteiro.
assert.equal(pickFresh(pool, 50, seen, random.seededRandom(4)).length, 20);

// rememberSeen: move para o fim (mais recente) sem duplicar.
assert.deepEqual([...rememberSeen([1, 2, 3], [2, 4])], [1, 3, 2, 4]);
assert.deepEqual([...rememberSeen([], [7])], [7]);


// Mistura de formatos: ~30% dos formatos novos quando há o bastante.
const mixedPool = [...pool, ...Array.from({ length: 10 }, (_, i) => ({ id: 100 + i, type: 'tf' }))];
const mixed = pickMixed(mixedPool, 10, [], random.seededRandom(4));
assert.equal(mixed.length, 10);
assert.equal(mixed.filter((q) => q.type).length, 3);
// Poucos especiais: usa os que há e completa com clássicas.
const fewSpecial = [...pool, { id: 200, type: 'order' }];
assert.equal(pickMixed(fewSpecial, 10, [], random.seededRandom(5)).filter((q) => q.type).length, 1);
// Poucas clássicas: completa com especiais.
const fewClassic = [{ id: 1 }, ...Array.from({ length: 10 }, (_, i) => ({ id: 100 + i, type: 'tf' }))];
assert.equal(pickMixed(fewClassic, 5, [], random.seededRandom(6)).length, 5);

console.log('fresh: ok');
