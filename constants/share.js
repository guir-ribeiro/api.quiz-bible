// Texto de compartilhamento do Desafio do Dia — lógica pura, sem React,
// para poder ser testada em scripts/test-share.cjs.

// Página que manda cada pessoa para a loja certa (app/baixar.js).
// Quem recebe no WhatsApp pode ter Android ou iPhone, então um link só.
import { SITE_URL } from './site';

export const DOWNLOAD_URL = `${SITE_URL}/baixar`;

// 20261213 → "13/12"
export function formatDayKey(dayKey) {
  const s = String(dayKey);
  if (!/^\d{8}$/.test(s)) return '';
  return `${s.slice(6, 8)}/${s.slice(4, 6)}`;
}

// "10110" (vindo dos params da rota) → [true, false, true, true, false]
export function parseResults(raw) {
  if (typeof raw !== 'string' || !/^[01]+$/.test(raw)) return [];
  return [...raw].map((ch) => ch === '1');
}

// Sem pontos nem nomes: só a grade de acertos, que não entrega as respostas
// e deixa quem recebe curioso para tentar as mesmas perguntas.
export function buildDailyShareText({ dayKey, results, streak = 0 }) {
  const hits = results.filter(Boolean).length;
  const grid = results.map((ok) => (ok ? '🟩' : '🟥')).join('');
  const day = formatDayKey(dayKey);

  const lines = [
    `Duelo Bíblico · Desafio do Dia${day ? ` ${day}` : ''}`,
    `${grid} ${hits}/${results.length}`,
  ];
  if (streak >= 2) lines.push(`🔥 ${streak} dias seguidos`);
  lines.push('', 'Hoje as perguntas são as mesmas para todo mundo. Consegue fazer melhor?', DOWNLOAD_URL);
  return lines.join('\n');
}

// Partida livre sozinho: as perguntas foram sorteadas, então o convite é
// para jogar, não para comparar as mesmas perguntas.
export function buildSoloShareText({ hits, total }) {
  const headline = total > 0 && hits === total
    ? `Gabaritei ${total} de ${total} perguntas bíblicas! 🏆`
    : `Acertei ${hits} de ${total} perguntas bíblicas.`;
  return [
    'Duelo Bíblico 📖',
    headline,
    '',
    'Quanto você acerta? Baixe grátis e jogue:',
    DOWNLOAD_URL,
  ].join('\n');
}

const MEDALS = ['🥇', '🥈', '🥉'];

// Posição de cada time no placar já ordenado; empatados dividem a posição
// (50, 50, 30 → 1º, 1º, 3º). Retorna índices a partir de 0.
export function rankPositions(ranking) {
  return ranking.map((team) => ranking.findIndex((t) => t.score === team.score));
}

// Partida em grupo: o placar é o que as famílias gostam de postar.
// `ranking` já vem ordenado do maior para o menor placar.
export function buildGroupShareText({ ranking }) {
  const [first, second] = ranking;
  const tie = second && second.score === first.score;
  const positions = rankPositions(ranking);
  const lines = [
    tie ? '🤝 Deu empate no Duelo Bíblico!' : `🏆 ${first.name} venceu o Duelo Bíblico!`,
    '',
    ...ranking.map((team, i) => `${MEDALS[positions[i]] ?? `${positions[i] + 1}º`} ${team.name} — ${team.score} pts`),
    '',
    'Quiz bíblico para jogar em família, grátis:',
    DOWNLOAD_URL,
  ];
  return lines.join('\n');
}

// Título do cartão de Stories do grupo: [linha creme, linha dourada].
export function groupHeadline(ranking) {
  const [first, second] = ranking;
  if (second && second.score === first.score) return ['Deu empate', 'no duelo!'];
  return [first.name, 'venceu o duelo!'];
}
