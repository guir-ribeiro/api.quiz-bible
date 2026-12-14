import AsyncStorage from '@react-native-async-storage/async-storage';
import { shuffle } from './random';

// Perguntas já vistas neste aparelho, da mais antiga para a mais recente.
// Serve para a partida preferir perguntas inéditas e só então repetir,
// começando pelas que a pessoa viu há mais tempo.
const KEY = '@duelo_biblico:vistas';
const MAX_REMEMBERED = 2000; // o banco inteiro cabe; o limite só evita crescer sem fim

/**
 * Escolhe `count` perguntas de `pool`: primeiro as nunca vistas (em ordem
 * aleatória), depois as vistas há mais tempo. A ordem final é embaralhada
 * para as repetidas não ficarem todas no fim da partida.
 */
export function pickFresh(pool, count, seenIds = [], rand = Math.random) {
  const seenOrder = new Map(seenIds.map((id, i) => [id, i]));
  const unseen = [];
  const seen = [];
  for (const q of shuffle(pool, rand)) (seenOrder.has(q.id) ? seen : unseen).push(q);
  seen.sort((a, b) => seenOrder.get(a.id) - seenOrder.get(b.id));
  return shuffle([...unseen, ...seen].slice(0, count), rand);
}

// Parte da partida reservada aos formatos novos (verdadeiro ou falso, quem
// disse, completar, ordenar). Sorteio puro daria ~1 em cada 8 perguntas e
// muitas partidas curtas sem nenhum; com a cota, toda partida varia o ritmo.
const SPECIAL_SHARE = 0.3;

/**
 * Como `pickFresh`, mas garante a mistura de formatos: cerca de 30% das
 * perguntas vêm dos formatos novos, quando o tema/nível tem o bastante.
 */
export function pickMixed(pool, count, seenIds = [], rand = Math.random) {
  const special = pool.filter((q) => q.type);
  const classic = pool.filter((q) => !q.type);
  const wanted = Math.min(special.length, Math.round(count * SPECIAL_SHARE));
  const classicCount = Math.min(classic.length, count - wanted);
  const specialCount = Math.min(special.length, count - classicCount);
  return shuffle([
    ...pickFresh(special, specialCount, seenIds, rand),
    ...pickFresh(classic, classicCount, seenIds, rand),
  ], rand);
}

/** Move `newIds` para o fim da lista (vistas agora) sem duplicar. */
export function rememberSeen(seenIds, newIds) {
  const latest = new Set(newIds);
  return [...seenIds.filter((id) => !latest.has(id)), ...newIds].slice(-MAX_REMEMBERED);
}

// ── Armazenamento ────────────────────────────────────────────────
// Como o progresso, é um extra: se falhar, a partida sorteia como antes.

export async function loadSeenIds() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const ids = raw ? JSON.parse(raw) : [];
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

export async function markSeen(ids) {
  const valid = ids.filter(Number.isInteger);
  if (valid.length === 0) return;
  try {
    const next = rememberSeen(await loadSeenIds(), valid);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignora: perder o histórico só faz voltar ao sorteio comum
  }
}
