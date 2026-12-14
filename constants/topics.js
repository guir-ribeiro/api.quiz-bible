// Temas de partida. Cada pergunta do banco tem um `topic` com uma destas
// chaves (exceto ALL_TOPICS, que é "sem filtro").

export const ALL_TOPICS = 'todos';

export const TOPICS = [
  { key: ALL_TOPICS, label: 'Bíblia toda', icon: 'book-open-page-variant' },
  { key: 'jesus', label: 'Vida de Jesus', icon: 'cross' },
  { key: 'origens', label: 'Criação e patriarcas', icon: 'earth' },
  { key: 'exodo', label: 'Moisés e o Êxodo', icon: 'waves' },
  { key: 'reis', label: 'Juízes e reis', icon: 'crown' },
  { key: 'profetas', label: 'Profetas', icon: 'script-text-outline' },
  { key: 'sabedoria', label: 'Salmos e sabedoria', icon: 'lightbulb-on-outline' },
  { key: 'igreja', label: 'Igreja e apóstolos', icon: 'church' },
  { key: 'geral', label: 'Livros e autores', icon: 'bookshelf' },
];

export function filterQuestions(bank, { topic = ALL_TOPICS, difficulty }) {
  return bank.filter((q) => q.difficulty === difficulty && (topic === ALL_TOPICS || q.topic === topic));
}
