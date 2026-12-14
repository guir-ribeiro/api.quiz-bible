import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors as c } from '../constants/theme';
import { compareChallenge } from '../constants/challenge';

const OUTCOME = {
  won: { icon: 'trophy', color: c.gold, title: 'Você venceu o desafio!' },
  tie: { icon: 'handshake', color: c.mint, title: 'Deu empate!' },
  lost: { icon: 'sword', color: c.danger, title: 'Não foi dessa vez' },
  unknown: { icon: 'flag-checkered', color: c.gold, title: 'Desafio concluído' },
};

// Placar de quem aceitou um desafio contra quem desafiou.
export default function ChallengeScoreCard({ playerName, hits, challenger }) {
  const outcome = compareChallenge({ hits, challengerHits: challenger.hits });
  const { icon, color, title } = OUTCOME[outcome];
  const rivalName = challenger.name || 'Seu amigo';

  return (
    <View style={styles.card} accessible accessibilityLabel={`${title} Você acertou ${hits}, ${rivalName} acertou ${challenger.hits ?? 'um número desconhecido'} de ${challenger.total}.`}>
      <MaterialCommunityIcons name={icon} size={30} color={color} />
      <Text style={[styles.title, { color }]}>{title}</Text>
      {challenger.hits != null && (
        <View style={styles.row}>
          <Side name={playerName} value={hits} highlight={outcome !== 'lost'} />
          <Text style={styles.versus}>×</Text>
          <Side name={rivalName} value={challenger.hits} highlight={outcome !== 'won'} />
        </View>
      )}
      <Text style={styles.caption}>acertos em {challenger.total} perguntas</Text>
    </View>
  );
}

function Side({ name, value, highlight }) {
  return (
    <View style={styles.side}>
      <Text style={[styles.value, highlight && { color: c.gold }]}>{value}</Text>
      <Text style={styles.name} numberOfLines={1}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', alignItems: 'center', backgroundColor: c.surface, borderRadius: 20, borderWidth: 1, borderColor: c.border, paddingVertical: 18, paddingHorizontal: 16, marginBottom: 16 },
  title: { fontSize: 20, fontWeight: '900', marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  side: { alignItems: 'center', width: 120 },
  value: { color: c.text, fontSize: 40, fontWeight: '900' },
  name: { color: c.muted, fontSize: 13, marginTop: 2, maxWidth: 120 },
  versus: { color: c.muted, fontSize: 22, fontWeight: '700', marginHorizontal: 8 },
  caption: { color: c.muted, fontSize: 12, marginTop: 8 },
});
