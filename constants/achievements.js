// Derived from existing saved progress; replaying a daily never awards another day.
export function getAchievements(progress) {
  return [
    { id: 'first', title: 'Primeiro passo', description: 'Conclua 1 desafio diário', icon: 'flag-checkered', value: progress.totalDailies, target: 1 },
    { id: 'streak', title: 'Chama acesa', description: 'Alcance 3 dias seguidos', icon: 'fire', value: progress.bestStreak, target: 3 },
    { id: 'perfect', title: 'Na mosca', description: 'Acerte as 5 perguntas do dia', icon: 'bullseye-arrow', value: progress.bestHits, target: 5 },
    { id: 'journey', title: 'Explorador', description: 'Conclua 10 desafios diários', icon: 'compass-outline', value: progress.totalDailies, target: 10 },
  ].map((item) => ({ ...item, unlocked: item.value >= item.target }));
}

export function getJourney(progress) {
  const completed = progress.totalDailies || 0;
  const stages = [
    { title: 'Primeiros passos', target: 1 },
    { title: 'Criando o hábito', target: 3 },
    { title: 'Explorando a Palavra', target: 7 },
    { title: 'Jornada de sabedoria', target: 14 },
    { title: 'Conhecimento que cresce', target: 30 },
  ];
  const next = stages.find((stage) => completed < stage.target);
  return next ? { ...next, completed } : { title: 'Uma jornada sem fim', target: (Math.floor(completed / 30) + 1) * 30, completed };
}
