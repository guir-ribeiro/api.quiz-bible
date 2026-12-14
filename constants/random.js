// Sorteios do jogo. Tudo aceita um `rand` opcional para que o Desafio do
// Dia possa usar um gerador com semente (mesmo dia → mesmo sorteio) e as
// partidas livres usem Math.random.

// Gerador pseudoaleatório com semente (mulberry32).
export function seededRandom(seed) {
  let a = seed;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher–Yates: devolve uma cópia embaralhada, sem viés.
export function shuffle(items, rand = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Embaralha as alternativas e reaponta `correct` para a nova posição.
// Sem isso a resposta certa fica onde foi escrita no banco, e no banco
// atual ela está na letra C em 43% das perguntas.
// Verdadeiro/Falso fica sempre nessa ordem; "coloque em ordem" ganha
// `answerOrder` (veja constants/questionTypes.js).
export function shuffleOptions(question, rand = Math.random) {
  if (question.type === 'tf') return question;
  if (question.type === 'order') return shuffleOrderItems(question, rand);
  const order = shuffle(question.options.map((_, i) => i), rand);
  return {
    ...question,
    options: order.map((i) => question.options[i]),
    correct: order.indexOf(question.correct),
  };
}

// Os itens chegam na ordem certa; nunca devolve essa mesma ordem, senão
// a pergunta se responderia sozinha.
function shuffleOrderItems(question, rand) {
  const identity = question.options.map((_, i) => i);
  let order = shuffle(identity, rand);
  while (order.every((v, i) => v === i)) order = shuffle(identity, rand);
  return {
    ...question,
    options: order.map((i) => question.options[i]),
    answerOrder: identity.map((i) => order.indexOf(i)),
  };
}
