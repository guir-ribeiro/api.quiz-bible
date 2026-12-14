// "Desafie um amigo": o link carrega as perguntas (pelos ids fixos do
// banco) e a semente que embaralhou as alternativas. Quem abre o link joga
// exatamente as mesmas perguntas, na mesma ordem, sem servidor nenhum.
// Lógica pura — testada em scripts/test-challenge.cjs.

import { seededRandom, shuffleOptions } from './random';
import { SITE_URL } from './site';

const MAX_SEED = 2 ** 31;
const MAX_NAME_LENGTH = 32;
const MAX_QUESTIONS = 50;

export function createSeed(rand = Math.random) {
  return Math.floor(rand() * MAX_SEED);
}

// As alternativas são embaralhadas com a semente, na ordem das perguntas:
// os dois lados do desafio chegam à mesma ordem de A, B, C e D.
export function arrangeQuestions(selected, seed) {
  const rand = seededRandom(seed);
  return selected.map((q) => shuffleOptions(q, rand));
}

// Parâmetros curtos para a URL: ids e semente em base 36.
export function encodeChallenge({ ids, seed, name, hits, total }) {
  const params = {
    q: ids.map((id) => id.toString(36)).join('.'),
    s: seed.toString(36),
    a: String(hits),
    t: String(total),
  };
  const cleanName = (name ?? '').trim().slice(0, MAX_NAME_LENGTH);
  if (cleanName) params.n = cleanName;
  return params;
}

export function buildChallengeUrl(challenge) {
  const query = Object.entries(encodeChallenge(challenge))
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return `${SITE_URL}/desafio?${query}`;
}

const asString = (value) => (Array.isArray(value) ? value[0] : value);

/**
 * Lê os parâmetros do link. Devolve null se o link estiver quebrado ou se
 * alguma pergunta não existir mais no banco (link de uma versão antiga).
 */
export function decodeChallenge(params, bank) {
  const rawIds = asString(params?.q);
  const rawSeed = asString(params?.s);
  if (!rawIds || !rawSeed || !/^[0-9a-z]+(\.[0-9a-z]+)*$/.test(rawIds) || !/^[0-9a-z]+$/.test(rawSeed)) return null;

  const ids = rawIds.split('.').map((part) => parseInt(part, 36));
  if (ids.length > MAX_QUESTIONS) return null;
  const byId = new Map(bank.map((q) => [q.id, q]));
  const selected = ids.map((id) => byId.get(id));
  if (selected.some((q) => !q)) return null;

  const total = Number(asString(params.t));
  const hits = Number(asString(params.a));
  const hasScore = Number.isInteger(total) && Number.isInteger(hits) && total === ids.length && hits >= 0 && hits <= total;

  return {
    questions: arrangeQuestions(selected, parseInt(rawSeed, 36)),
    challenger: {
      name: (asString(params.n) ?? '').trim().slice(0, MAX_NAME_LENGTH),
      hits: hasScore ? hits : null,
      total: ids.length,
    },
  };
}

// Resultado de quem aceitou o desafio, comparado com quem desafiou.
export function compareChallenge({ hits, challengerHits }) {
  if (challengerHits == null) return 'unknown';
  if (hits > challengerHits) return 'won';
  if (hits < challengerHits) return 'lost';
  return 'tie';
}

const displayName = (name) => name || 'Seu amigo';

export function buildChallengeShareText({ url, hits, total }) {
  const headline = hits === total
    ? `Gabaritei ${total} de ${total} perguntas bíblicas! 🏆`
    : `Acertei ${hits} de ${total} perguntas bíblicas.`;
  return [
    'Duelo Bíblico 📖',
    headline,
    '',
    'Te desafio a fazer melhor, com as mesmas perguntas:',
    url,
  ].join('\n');
}

export function buildChallengeReplyText({ challengerName, challengerHits, hits, total, downloadUrl }) {
  const outcome = compareChallenge({ hits, challengerHits });
  const headline = {
    won: `Aceitei seu desafio no Duelo Bíblico e ganhei: ${hits} × ${challengerHits}! 😎`,
    lost: `Aceitei seu desafio no Duelo Bíblico: fiz ${hits} de ${total}, você ganhou dessa vez (${challengerHits}). 🙏`,
    tie: `Aceitei seu desafio no Duelo Bíblico e deu empate: ${hits} × ${challengerHits}! 🤝`,
    unknown: `Aceitei seu desafio no Duelo Bíblico: fiz ${hits} de ${total}.`,
  }[outcome];
  const greeting = challengerName ? `${challengerName}, ${headline[0].toLowerCase()}${headline.slice(1)}` : headline;
  return [greeting, '', 'Quero revanche! Baixe o app:', downloadUrl].join('\n');
}

export function challengeHeadline({ challengerName, challengerHits, total }) {
  const name = displayName(challengerName);
  if (challengerHits == null) return { title: `${name} te desafiou!`, subtitle: `${total} perguntas bíblicas. Quanto você acerta?` };
  return {
    title: `${name} te desafiou!`,
    subtitle: `Acertou ${challengerHits} de ${total} perguntas. Consegue fazer melhor?`,
  };
}
