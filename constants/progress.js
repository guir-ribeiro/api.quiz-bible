import AsyncStorage from '@react-native-async-storage/async-storage';
import { dayKeyToDate, getDayKey } from './dailyChallenge';

const KEY = '@duelo_biblico:progresso';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const EMPTY_PROGRESS = {
  currentStreak: 0,   // dias seguidos fazendo o Desafio do Dia
  bestStreak: 0,      // maior sequência já alcançada
  lastDailyKey: null, // dayKey do último desafio concluído
  totalDailies: 0,    // total de desafios diários concluídos
  bestHits: 0,        // melhor nº de acertos num desafio
  bestScore: 0,       // maior pontuação num desafio
};

// Quantos dias inteiros separam dois dayKeys.
export function daysBetween(fromKey, toKey) {
  const a = dayKeyToDate(fromKey);
  const b = dayKeyToDate(toKey);
  return Math.round((b - a) / MS_PER_DAY);
}

/**
 * Calcula o novo progresso após concluir o desafio de `todayKey`.
 * Função pura — separada do armazenamento para poder ser testada.
 */
export function applyDailyCompletion(progress, todayKey, result = {}) {
  const p = { ...EMPTY_PROGRESS, ...progress };

  // Já concluiu hoje: não conta de novo, mas mantém o melhor resultado.
  if (p.lastDailyKey === todayKey) {
    return {
      ...p,
      bestHits: Math.max(p.bestHits, result.hits ?? 0),
      bestScore: Math.max(p.bestScore, result.score ?? 0),
    };
  }

  const gap = p.lastDailyKey == null ? null : daysBetween(p.lastDailyKey, todayKey);
  // Jogou ontem → sequência continua. Qualquer outro caso → recomeça em 1.
  const currentStreak = gap === 1 ? p.currentStreak + 1 : 1;

  return {
    currentStreak,
    bestStreak: Math.max(p.bestStreak, currentStreak),
    lastDailyKey: todayKey,
    totalDailies: p.totalDailies + 1,
    bestHits: Math.max(p.bestHits, result.hits ?? 0),
    bestScore: Math.max(p.bestScore, result.score ?? 0),
  };
}

/**
 * A sequência exibida na tela. Se a pessoa perdeu um dia, a sequência
 * guardada está "vencida" — mostramos 0 sem precisar reescrever o disco.
 */
export function getDisplayStreak(progress, todayKey = getDayKey()) {
  if (!progress?.lastDailyKey) return 0;
  const gap = daysBetween(progress.lastDailyKey, todayKey);
  // Hoje (0) ou ontem (1) → sequência ainda viva.
  return gap <= 1 ? progress.currentStreak : 0;
}

export function isDailyDone(progress, todayKey = getDayKey()) {
  return progress?.lastDailyKey === todayKey;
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

export async function saveDailyCompletion(result) {
  try {
    const todayKey = getDayKey();
    const current = await loadProgress();
    const next = applyDailyCompletion(current, todayKey, result);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}
