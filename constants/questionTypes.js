// Formatos de pergunta. Sem `type` é a múltipla escolha clássica; os demais
// usam os mesmos campos (`options`, `correct`) com algumas diferenças:
//
//   tf       — afirmação em `question`; options sempre ['Verdadeiro', 'Falso'],
//              nessa ordem (não são embaralhadas).
//   quote    — fala bíblica em `quote`; o jogador escolhe quem a disse.
//   complete — versículo em `verse` com uma lacuna `___`; escolhe a palavra.
//   order    — no banco, `options` está na ordem CERTA e não há `correct`.
//              Depois de embaralhar (random.shuffleOptions), `answerOrder`
//              guarda os índices exibidos na ordem certa.

export const QUESTION_TYPES = {
  tf: { label: 'VERDADEIRO OU FALSO?', icon: 'scale-balance' },
  quote: { label: 'QUEM DISSE?', icon: 'format-quote-open' },
  complete: { label: 'COMPLETE O VERSÍCULO', icon: 'text-short' },
  order: { label: 'SEQUÊNCIA', icon: 'sort-numeric-ascending' },
};

export const BLANK = '___';

const TURN_SECONDS = 20;
const ORDER_TURN_SECONDS = 30; // tocar quatro itens pede mais tempo

export function isSpecialFormat(question) {
  return Boolean(question?.type);
}

export function secondsFor(question) {
  return question?.type === 'order' ? ORDER_TURN_SECONDS : TURN_SECONDS;
}

/** Ordem certa dos itens já embaralhados (para a revisão final). */
export function orderedOptions(question) {
  return (question.answerOrder ?? question.options.map((_, i) => i)).map((i) => question.options[i]);
}

/** A resposta certa em texto, para a revisão final. */
export function answerText(question) {
  if (question.type === 'order') return orderedOptions(question).join(' → ');
  return question.options[question.correct];
}

/** O enunciado em texto corrido (revisão final, leitores de tela). */
export function promptText(question) {
  if (question.type === 'quote') return `“${question.quote}” — ${question.question}`;
  if (question.type === 'complete') return `${question.question}: ${question.verse.replace(BLANK, '_____')}`;
  return question.question;
}

/** A sequência tocada pelo jogador está na ordem certa? */
export function isRightOrder(question, picks) {
  const expected = question.answerOrder ?? [];
  return picks.length === expected.length && picks.every((pick, i) => pick === expected[i]);
}
