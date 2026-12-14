import AsyncStorage from '@react-native-async-storage/async-storage';
import { dayKeyToDate, getDayKey } from './dailyChallenge';

const KEY = '@duelo_biblico:progresso';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Partidas livres a partir deste tamanho também contam como dia jogado.
export const MIN_QUESTIONS_FOR_STREAK = 5;

// Meta diária de pontos (somando todas as partidas do dia). 50 = cinco
// acertos fáceis, ou um Desafio do Dia bem jogado.
export const DAILY_POINTS_GOAL = 50;

export const EMPTY_PROGRESS = {
  currentStreak: 0,    // dias seguidos jogando (Desafio do Dia ou partida livre)
  bestStreak: 0,       // maior sequência já alcançada
  lastPlayedKey: null, // dayKey do último dia jogado — é o que move a sequência
  lastDailyKey: null,  // dayKey do último Desafio do Dia concluído
  totalDailies: 0,    // total de desafios diários concluídos
  bestHits: 0,        // melhor nº de acertos num desafio
  bestScore: 0,       // maior pontuação num desafio
  totalPoints: 0,      // pontos somados de todas as partidas, desde sempre
  pointsTodayKey: null, // dia a que `pointsToday` se refere
  pointsToday: 0,      // pontos somados hoje (meta diária)
};

// Quantos dias inteiros separam dois dayKeys.
export function daysBetween(fromKey, toKey) {
  const a = dayKeyToDate(fromKey);
  const b = dayKeyToDate(toKey);
  return Math.round((b - a) / MS_PER_DAY);
}

// Quem jogou antes da 1.3.1 só tem lastDailyKey: ele vale como último dia jogado.
function lastPlayed(progress) {
  return progress?.lastPlayedKey ?? progress?.lastDailyKey ?? null;
}

/**
 * Marca `todayKey` como dia jogado e atualiza a sequência.
 * Função pura — separada do armazenamento para poder ser testada.
 */
export function applyPlayedDay(progress, todayKey) {
  const p = { ...EMPTY_PROGRESS, ...progress };
  const last = lastPlayed(p);
  if (last === todayKey) return { ...p, lastPlayedKey: todayKey };

  const gap = last == null ? null : daysBetween(last, todayKey);
  // Jogou ontem → sequência continua. Qualquer outro caso → recomeça em 1.
  const currentStreak = gap === 1 ? p.currentStreak + 1 : 1;
  return {
    ...p,
    currentStreak,
    bestStreak: Math.max(p.bestStreak, currentStreak),
    lastPlayedKey: todayKey,
  };
}

/**
 * Calcula o novo progresso após concluir o Desafio do Dia de `todayKey`.
 * Além de contar como dia jogado, guarda os números do desafio.
 */
export function applyDailyCompletion(progress, todayKey, result = {}) {
  const p = applyPlayedDay(progress, todayKey);
  const firstToday = p.lastDailyKey !== todayKey; // refazer o desafio não conta de novo
  return {
    ...p,
    lastDailyKey: todayKey,
    totalDailies: p.totalDailies + (firstToday ? 1 : 0),
    bestHits: Math.max(p.bestHits, result.hits ?? 0),
    bestScore: Math.max(p.bestScore, result.score ?? 0),
  };
}

/** Soma os pontos de uma partida ao dia de hoje e ao total. */
export function applyPoints(progress, todayKey, points) {
  const p = { ...EMPTY_PROGRESS, ...progress };
  const gained = Math.max(0, Math.round(points) || 0);
  return {
    ...p,
    totalPoints: p.totalPoints + gained,
    pointsTodayKey: todayKey,
    pointsToday: getPointsToday(p, todayKey) + gained,
  };
}

/**
 * Registra uma partida concluída: pontos sempre; dia jogado se a partida
 * conta para a sequência; e os números do Desafio do Dia, se for ele.
 */
export function applyGame(progress, todayKey, { daily = false, countsForStreak = false, hits = 0, score = 0, points = 0 } = {}) {
  let p = { ...EMPTY_PROGRESS, ...progress };
  if (daily) p = applyDailyCompletion(p, todayKey, { hits, score });
  else if (countsForStreak) p = applyPlayedDay(p, todayKey);
  return applyPoints(p, todayKey, points);
}

export function getPointsToday(progress, todayKey = getDayKey()) {
  return progress?.pointsTodayKey === todayKey ? progress.pointsToday || 0 : 0;
}

/**
 * A sequência exibida na tela. Se a pessoa perdeu um dia, a sequência
 * guardada está "vencida" — mostramos 0 sem precisar reescrever o disco.
 */
export function getDisplayStreak(progress, todayKey = getDayKey()) {
  const last = lastPlayed(progress);
  if (!last) return 0;
  const gap = daysBetween(last, todayKey);
  // Hoje (0) ou ontem (1) → sequência ainda viva.
  return gap <= 1 ? progress.currentStreak : 0;
}

export function isDailyDone(progress, todayKey = getDayKey()) {
  return progress?.lastDailyKey === todayKey;
}

export function hasPlayedToday(progress, todayKey = getDayKey()) {
  return lastPlayed(progress) === todayKey;
}

// ── Armazenamento ────────────────────────────────────────────────
// Persistência é um extra: se falhar, o app segue funcionando normal.

export async function loadProgress() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...EMPTY_PROGRESS, ...JSON.parse(raw) } : { ...EMPTY_PROGRESS };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

async function updateProgress(apply) {
  try {
    const next = apply(await loadProgress(), getDayKey());
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

// Uma gravação só por partida: duas leituras-e-escritas seguidas poderiam
// se atropelar e perder uma delas.
export function recordGame(game) {
  return updateProgress((current, todayKey) => applyGame(current, todayKey, game));
}
