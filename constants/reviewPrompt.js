// Quando pedir a avaliação na loja. Lógica pura, testada em
// scripts/test-review.cjs; o pedido em si fica em hooks/useReviewPrompt.js.
//
// Pedir cedo demais ou depois de uma partida ruim rende nota baixa, e o
// sistema limita quantas vezes a janela aparece. Por isso: só depois de
// algumas partidas, só num momento bom e no máximo a cada 60 dias.

export const MIN_GAMES_BEFORE_ASKING = 3;
export const DAYS_BETWEEN_ASKS = 60;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const GOOD_RESULT_RATIO = 0.7;

export const EMPTY_REVIEW_STATE = { gamesFinished: 0, lastAskedAt: null };

// Em grupo a partida em si é o momento bom (a família se divertiu junta).
export function isGoodResult({ isSolo, hits, total }) {
  if (!isSolo) return true;
  return total > 0 && hits / total >= GOOD_RESULT_RATIO;
}

export function shouldAskForReview({ gamesFinished, lastAskedAt }, goodResult, now = Date.now()) {
  if (!goodResult || gamesFinished < MIN_GAMES_BEFORE_ASKING) return false;
  return lastAskedAt == null || now - lastAskedAt >= DAYS_BETWEEN_ASKS * MS_PER_DAY;
}
