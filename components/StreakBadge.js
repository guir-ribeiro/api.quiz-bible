import { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { loadProgress, getDisplayStreak } from '../constants/progress';

/**
 * Selo compacto da sequência (🔥 N), reaproveitado entre as telas.
 *
 * Carrega o progresso sozinho, então basta plantar o componente onde
 * for preciso. Some quando não há sequência viva — nas telas internas
 * um "0" seria só ruído; o convite para começar mora na tela inicial.
 */
// `value` vem de quem acabou de salvar o progresso; sem ele, lê do aparelho.
export default function StreakBadge({ value, style }) {
  const [stored, setStored] = useState(0);
  const streak = value ?? stored;

  useEffect(() => {
    let alive = true;
    loadProgress().then((p) => {
      if (alive) setStored(getDisplayStreak(p));
    });
    return () => { alive = false; };
  }, []);

  if (streak <= 0) return null;

  return (
    <View style={[styles.badge, style]}>
      <MaterialCommunityIcons name="fire" size={14} color="#ff9800" />
      <Text style={styles.txt}>{streak}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,152,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,152,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  txt: {
    color: '#ff9800',
    fontWeight: '900',
    fontSize: 13,
  },
});
