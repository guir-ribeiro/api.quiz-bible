import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { EMPTY_REVIEW_STATE, shouldAskForReview } from '../constants/reviewPrompt';

const KEY = '@duelo_biblico:avaliacao';
// Espera a animação do resultado antes de abrir a janela da loja.
const DELAY_MS = 2500;

async function recordGameAndMaybeAsk(goodResult) {
  const raw = await AsyncStorage.getItem(KEY);
  const saved = { ...EMPTY_REVIEW_STATE, ...(raw ? JSON.parse(raw) : {}) };
  const state = { ...saved, gamesFinished: saved.gamesFinished + 1 };

  if (shouldAskForReview(state, goodResult) && (await StoreReview.hasAction())) {
    await StoreReview.requestReview();
    state.lastAskedAt = Date.now();
  }
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

/** Conta a partida concluída e, se for a hora, pede a avaliação na loja. */
export function useReviewPrompt({ enabled, goodResult }) {
  useEffect(() => {
    if (!enabled) return undefined;
    const timer = setTimeout(() => {
      // Avaliação é um extra: qualquer falha passa em silêncio.
      recordGameAndMaybeAsk(goodResult).catch(() => {});
    }, DELAY_MS);
    return () => clearTimeout(timer);
    // Uma vez por tela de resultado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
