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

// O link leva tudo num token só (?d=…), em base64url: versão, quantidade
// de perguntas, acertos, semente (4 bytes), ids (2 bytes cada) e o nome em
// UTF-8. Fica mais curto e sem os "%C3%B4" que os acentos viravam na URL.
// Links antigos (?q=…&s=…&a=…&t=…&n=…), gerados pela 1.3.0/1.3.1, continuam
// sendo lidos por decodeChallenge.
const TOKEN_VERSION = 1;
const NO_SCORE = 255;
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function toBase64Url(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = [18, 12, 6, 0].map((shift) => B64[(n >> shift) & 63]);
    out += chars.slice(0, Math.min(4, bytes.length - i + 1)).join('');
  }
  return out;
}

function fromBase64Url(text) {
  if (!/^[A-Za-z0-9_-]+$/.test(text) || text.length % 4 === 1) return null;
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of text) {
    buffer = (buffer << 6) | B64.indexOf(ch);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  return bytes;
}

const utf8Bytes = (text) => {
  const bytes = [];
  const escaped = encodeURIComponent(text);
  for (let i = 0; i < escaped.length; i++) {
    if (escaped[i] === '%') { bytes.push(parseInt(escaped.slice(i + 1, i + 3), 16)); i += 2; } else bytes.push(escaped.charCodeAt(i));
  }
  return bytes;
};

const utf8Text = (bytes) => {
  try {
    return decodeURIComponent(bytes.map((b) => `%${b.toString(16).padStart(2, '0')}`).join(''));
  } catch {
    return '';
  }
};

// Corta por caractere, não por unidade UTF-16: emoji no fim do nome não
// vira meio caractere (que quebraria o encodeURIComponent).
const cleanName = (name) => Array.from((name ?? '').trim()).slice(0, MAX_NAME_LENGTH).join('').trim();

export function encodeChallenge({ ids, seed, name, hits, total }) {
  if (ids.length > MAX_QUESTIONS || ids.some((id) => !(id >= 0 && id <= 0xffff))) throw Error('Challenge out of range');
  const hasScore = Number.isInteger(hits) && total === ids.length && hits >= 0 && hits <= total;
  const bytes = [
    TOKEN_VERSION,
    ids.length,
    hasScore ? hits : NO_SCORE,
    (seed >>> 24) & 255, (seed >>> 16) & 255, (seed >>> 8) & 255, seed & 255,
    ...ids.flatMap((id) => [id >> 8, id & 255]),
    ...utf8Bytes(cleanName(name)),
  ];
  return { d: toBase64Url(bytes) };
}

export function buildChallengeUrl(challenge) {
  return `${SITE_URL}/desafio?d=${encodeChallenge(challenge).d}`;
}

const asString = (value) => (Array.isArray(value) ? value[0] : value);

function readToken(token) {
  const bytes = fromBase64Url(token);
  if (!bytes || bytes.length < 7 || bytes[0] !== TOKEN_VERSION) return null;
  const count = bytes[1];
  const idsEnd = 7 + count * 2;
  if (count === 0 || count > MAX_QUESTIONS || bytes.length < idsEnd) return null;
  const ids = [];
  for (let i = 7; i < idsEnd; i += 2) ids.push((bytes[i] << 8) | bytes[i + 1]);
  return {
    ids,
    seed: ((bytes[3] << 24) | (bytes[4] << 16) | (bytes[5] << 8) | bytes[6]) >>> 0,
    hits: bytes[2] === NO_SCORE ? null : bytes[2],
    total: count,
    name: utf8Text(bytes.slice(idsEnd)),
  };
}

// Formato da 1.3.0/1.3.1: ids e semente em base 36, um parâmetro para cada coisa.
function readLegacy(params) {
  const rawIds = asString(params?.q);
  const rawSeed = asString(params?.s);
  if (!rawIds || !rawSeed || !/^[0-9a-z]+(\.[0-9a-z]+)*$/.test(rawIds) || !/^[0-9a-z]+$/.test(rawSeed)) return null;
  return {
    ids: rawIds.split('.').map((part) => parseInt(part, 36)),
    seed: parseInt(rawSeed, 36),
    hits: Number(asString(params.a)),
    total: Number(asString(params.t)),
    name: asString(params.n) ?? '',
  };
}

/**
 * Lê os parâmetros do link. Devolve null se o link estiver quebrado ou se
 * alguma pergunta não existir mais no banco (link de uma versão antiga).
 */
export function decodeChallenge(params, bank) {
  const token = asString(params?.d);
  const raw = token ? readToken(token) : readLegacy(params);
  if (!raw) return null;

  const { ids, seed, total, hits } = raw;
  if (ids.length > MAX_QUESTIONS) return null;
  const byId = new Map(bank.map((q) => [q.id, q]));
  const selected = ids.map((id) => byId.get(id));
  if (selected.some((q) => !q)) return null;

  const hasScore = Number.isInteger(total) && Number.isInteger(hits) && total === ids.length && hits >= 0 && hits <= total;

  return {
    questions: arrangeQuestions(selected, seed),
    challenger: {
      name: cleanName(raw.name),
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
