// Lê um parâmetro de rota que carrega JSON. Ausente ou corrompido (link
// direto, página recarregada na web) vira o valor padrão em vez de derrubar
// a tela.
export function parseJsonParam(value, fallback) {
  if (typeof value !== 'string' || value === '') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
