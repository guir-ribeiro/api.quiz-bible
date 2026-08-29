import { questions } from '../app/questions';

export const DAILY_QUESTION_COUNT = 5;

// Gerador pseudoaleatório com semente (mulberry32).
// Precisamos que o sorteio seja determinístico: o mesmo dia gera sempre
// as mesmas perguntas, então a família toda pode comparar o resultado
// sem precisar de servidor nenhum.
function seededRandom(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Identificador estável do dia (ex: 20260829) — serve de semente e de
// chave pra saber se o jogador já fez o desafio de hoje.
export function getDayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return Number(`${y}${m}${d}`);
}

// Quantas perguntas de cada dificuldade entram no desafio diário.
// Sorteio puro deixaria dias com 3+ difíceis seguidas, o que desanima —
// esta mistura mantém a curva sempre convidativa e termina no desafio maior.
const DAILY_MIX = [
  ['easy', 2],
  ['medium', 2],
  ['hard', 1],
];

function shuffleSeeded(arr, rand) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// As perguntas do dia: mistura equilibrada das três dificuldades,
// sempre as mesmas para uma data específica.
export function getDailyQuestions(date = new Date()) {
  const rand = seededRandom(getDayKey(date));
  const selected = [];

  for (const [difficulty, count] of DAILY_MIX) {
    const pool = questions.filter((q) => q.difficulty === difficulty);
    selected.push(...shuffleSeeded(pool, rand).slice(0, count));
  }

  return selected;
}
