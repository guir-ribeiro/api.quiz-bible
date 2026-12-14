import { questions } from '../app/questions';
import { seededRandom, shuffle, shuffleOptions } from './random';

export const DAILY_QUESTION_COUNT = 5;

// Identificador estável do dia (ex: 20260829) — serve de semente e de
// chave pra saber se o jogador já fez o desafio de hoje.
export function getDayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return Number(`${y}${m}${d}`);
}

// Caminho inverso: 20260829 → Date local à meia-noite.
export function dayKeyToDate(key) {
  const s = String(key);
  return new Date(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8)));
}

export function isDayKey(value) {
  return /^\d{8}$/.test(String(value ?? ''));
}

// Quantas perguntas de cada dificuldade entram no desafio diário.
// Sorteio puro deixaria dias com 3+ difíceis seguidas, o que desanima —
// esta mistura mantém a curva sempre convidativa e termina no desafio maior.
const DAILY_MIX = [
  ['easy', 2],
  ['medium', 2],
  ['hard', 1],
];

// As perguntas do dia: mistura equilibrada das três dificuldades, sempre
// as mesmas (e com as alternativas na mesma ordem) para uma data — assim a
// família toda pode comparar o resultado sem precisar de servidor.
export function getDailyQuestions(date = new Date()) {
  const rand = seededRandom(getDayKey(date));
  const selected = [];

  for (const [difficulty, count] of DAILY_MIX) {
    // Só múltipla escolha clássica: os formatos novos (1.3.1) mudariam o
    // sorteio e quem está na versão anterior veria outro desafio no mesmo dia.
    const pool = questions.filter((q) => !q.type && q.difficulty === difficulty);
    selected.push(...shuffle(pool, rand).slice(0, count));
  }

  // As alternativas são embaralhadas depois da escolha, com o mesmo
  // gerador: a seleção do dia continua idêntica à das versões anteriores.
  return selected.map((q) => shuffleOptions(q, rand));
}
