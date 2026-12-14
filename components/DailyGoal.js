import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors as c } from '../constants/theme';

/**
 * Barra da meta diária de pontos. Na tela inicial mostra o andamento; no
 * resultado também mostra quanto a partida rendeu e comemora quando a meta
 * acaba de ser batida.
 */
export default function DailyGoal({ points, goal, gained = 0, justMet = false, style }) {
  const met = points >= goal;
  const pct = Math.min(points / goal, 1);
  const title = justMet ? 'Meta do dia batida!' : met ? 'Meta do dia cumprida' : 'Meta do dia';
  const detail = met
    ? `${points} pontos hoje`
    : `${points} de ${goal} pontos · faltam ${goal - points}`;

  return (
    <View
      accessible
      accessibilityLabel={`${title}. ${detail}${gained > 0 ? `. Esta partida rendeu ${gained} pontos` : ''}`}
      style={[styles.box, justMet && styles.boxCelebrate, style]}
    >
      <View style={styles.row}>
        <MaterialCommunityIcons name={met ? 'target-account' : 'target'} size={18} color={met ? c.mint : c.gold} />
        <Text style={[styles.title, justMet && styles.titleCelebrate]}>{title}</Text>
        {gained > 0 && <Text style={styles.gained}>+{gained}</Text>}
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%` }, met && styles.fillMet]} />
      </View>
      <Text style={styles.detail}>{detail}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', padding: 14, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  boxCelebrate: { borderColor: c.mint, backgroundColor: '#13302A' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  title: { flex: 1, color: c.text, fontSize: 14, fontWeight: '800' },
  titleCelebrate: { color: c.mint },
  gained: { color: c.gold, fontSize: 14, fontWeight: '900' },
  track: { height: 8, borderRadius: 4, backgroundColor: c.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: c.gold },
  fillMet: { backgroundColor: c.mint },
  detail: { color: c.muted, fontSize: 12, marginTop: 8 },
});
