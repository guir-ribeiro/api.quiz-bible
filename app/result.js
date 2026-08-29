import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useInterstitialAd } from '../hooks/useInterstitialAd';
import { saveDailyCompletion } from '../constants/progress';
import { scheduleAllNotifications } from '../hooks/useDailyVerseNotification';
import { getVerseOfTheDay } from '../constants/verses';
import StreakBadge from '../components/StreakBadge';

const MEDALS = [
  { color: '#ffd700', borderColor: '#b8860b', icon: 'crown',  size: 26 },
  { color: '#c0c0c0', borderColor: '#888',    icon: 'medal',  size: 22 },
  { color: '#cd7f32', borderColor: '#7a4a00', icon: 'medal',  size: 20 },
];

export default function Result() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { teams: t, missed: m, total: tot, daily } = useLocalSearchParams();
  const { showAd } = useInterstitialAd();
  const [streak, setStreak] = useState(null);

  const sorted = JSON.parse(t).sort((a, b) => b.score - a.score);
  const winner = sorted[0];
  const isSolo = sorted.length === 1;
  const missedQuestions = m ? JSON.parse(m) : [];

  // No solo, toda pergunta não acertada cai na lista de "missed",
  // então o número de acertos é o total menos essas.
  const verse = getVerseOfTheDay();
  const totalQuestions = tot ? Number(tot) : 0;
  const hits = Math.max(totalQuestions - missedQuestions.length, 0);
  const pct = totalQuestions ? hits / totalQuestions : 0;

  const soloFeedback =
    pct === 1 ? { icon: 'crown', color: '#ffd700', msg: 'Perfeito! Gabaritou o desafio.' }
    : pct >= 0.7 ? { icon: 'medal', color: '#ffd700', msg: 'Muito bem! Quase lá.' }
    : pct >= 0.4 ? { icon: 'book-open', color: '#c0c0c0', msg: 'Bom começo — siga estudando!' }
    : { icon: 'seedling', color: '#4caf50', msg: 'Todo mestre já foi aprendiz.' };

  const crownAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const slideAnim = useRef(new Animated.Value(-30)).current;

  // Registra a conclusão do Desafio do Dia (só ele conta pra sequência)
  useEffect(() => {
    if (!daily) return;
    let alive = true;
    saveDailyCompletion({ hits, score: winner.score }).then((p) => {
      if (!alive || !p) return;
      setStreak(p.currentStreak);
      // Refaz a fila: cancela o lembrete desta noite (já jogou) e atualiza
      // o texto dos próximos com a sequência nova.
      scheduleAllNotifications();
    });
    return () => { alive = false; };
  }, [daily]);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
      ]),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(crownAnim, { toValue: -8, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(crownAnim, { toValue: 0,  duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const restart = () => showAd(() => router.replace('/setup'));

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Título */}
        <Animated.View style={[styles.titleRow, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <MaterialCommunityIcons name="sword" size={18} color="rgba(255,215,0,0.5)" />
          <Text style={styles.title}>{isSolo ? 'DESAFIO CONCLUÍDO' : 'BATALHA ENCERRADA'}</Text>
          <MaterialCommunityIcons name="sword" size={18} color="rgba(255,215,0,0.5)" style={{ transform: [{ scaleX: -1 }] }} />
        </Animated.View>

        {/* Nas partidas livres o selo compacto basta — no desafio diário
            a sequência já aparece em destaque dentro do card. */}
        {!daily && <StreakBadge style={{ marginBottom: 18 }} />}

        {/* Card Vencedor / Resultado Solo */}
        <Animated.View style={[styles.winnerCard, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
          <View style={styles.glowBehind} />

          <Animated.View style={{ transform: [{ translateY: crownAnim }] }}>
            <FontAwesome5
              name={isSolo ? soloFeedback.icon : 'crown'}
              size={isSolo ? 54 : 70}
              color={isSolo ? soloFeedback.color : '#ffd700'}
            />
          </Animated.View>

          {isSolo ? (
            <>
              <Text style={styles.championLabel}>★  SEU RESULTADO  ★</Text>
              <Text style={styles.soloHits}>
                {hits}<Text style={styles.soloHitsTotal}>/{totalQuestions}</Text>
              </Text>
              <Text style={styles.soloHitsLabel}>ACERTOS</Text>
              <Text style={styles.soloMsg}>{soloFeedback.msg}</Text>

              <View style={styles.pointsBadge}>
                <MaterialCommunityIcons name="sword-cross" size={16} color="#ffd700" style={{ marginRight: 6 }} />
                <Text style={styles.pointsTxt}>{winner.score} PONTOS</Text>
              </View>

              {streak > 0 && (
                <View style={styles.streakBadge}>
                  <MaterialCommunityIcons name="fire" size={18} color="#ff9800" />
                  <Text style={styles.streakTxt}>
                    {streak} {streak === 1 ? 'DIA SEGUIDO' : 'DIAS SEGUIDOS'}
                  </Text>
                </View>
              )}
            </>
          ) : (
            <>
              <Text style={styles.championLabel}>★  GRANDE CAMPEÃO  ★</Text>
              <Text style={styles.winnerName}>{winner.name}</Text>

              <View style={styles.pointsBadge}>
                <MaterialCommunityIcons name="sword-cross" size={16} color="#ffd700" style={{ marginRight: 6 }} />
                <Text style={styles.pointsTxt}>{winner.score} PONTOS</Text>
              </View>
            </>
          )}
        </Animated.View>

        {/* Ranking */}
        {sorted.length > 1 && (
          <Animated.View style={[styles.rankCard, { opacity: fadeAnim }]}>
            <View style={styles.rankHeader}>
              <FontAwesome5 name="list-ol" size={14} color="#ffd700" />
              <Text style={styles.rankTitle}>CLASSIFICAÇÃO FINAL</Text>
            </View>

            {sorted.map((team, index) => {
              const medal = MEDALS[index] || { color: 'rgba(255,255,255,0.3)', borderColor: '#333', icon: 'circle', size: 14 };
              return (
                <View key={team.id} style={styles.rankItem}>
                  <View style={[styles.rankMedal, { backgroundColor: medal.color + '22', borderColor: medal.borderColor }]}>
                    <FontAwesome5 name={medal.icon} size={medal.size} color={medal.color} />
                  </View>
                  <Text style={[styles.rankPos, index === 0 && { color: '#ffd700' }]}>{index + 1}º</Text>
                  <Text style={[styles.rankName, index === 0 && { color: '#fff', fontWeight: '900' }]} numberOfLines={1}>
                    {team.name}
                  </Text>
                  <View style={styles.rankScoreBadge}>
                    <Text style={[styles.rankScore, index === 0 && { color: '#ffd700' }]}>{team.score}</Text>
                    <Text style={styles.rankPts}>pts</Text>
                  </View>
                </View>
              );
            })}
          </Animated.View>
        )}

        {/* Revisão Final: perguntas que ninguém acertou */}
        {missedQuestions.length > 0 && (
          <Animated.View style={[styles.reviewCard, { opacity: fadeAnim }]}>
            <View style={styles.rankHeader}>
              <FontAwesome5 name="book-open" size={14} color="#ffd700" />
              <Text style={styles.rankTitle}>REVISÃO — NINGUÉM ACERTOU</Text>
            </View>
            {missedQuestions.map((q, idx) => (
              <View key={idx} style={styles.reviewItem}>
                <Text style={styles.reviewQuestion}>{q.question}</Text>
                <Text style={styles.reviewAnswer}>✓ {q.options[q.correct]}</Text>
              </View>
            ))}
          </Animated.View>
        )}

        {/* Versículo do Dia — fecho de reflexão após a partida */}
        <Animated.View style={[styles.verseCard, { opacity: fadeAnim }]}>
          <View style={styles.rankHeader}>
            <FontAwesome5 name="bible" size={12} color="#ffd700" />
            <Text style={styles.rankTitle}>VERSÍCULO DO DIA</Text>
          </View>
          <Text style={styles.verseText}>“{verse.text}”</Text>
          <Text style={styles.verseRef}>{verse.ref}</Text>
        </Animated.View>

        {/* Botão Novo Duelo */}
        <TouchableOpacity style={styles.btn} onPress={restart} activeOpacity={0.85}>
          <MaterialCommunityIcons name="sword-cross" size={24} color="#001a33" style={{ marginRight: 10 }} />
          <Text style={styles.btnTxt}>NOVO DUELO</Text>
        </TouchableOpacity>

        <Text style={styles.footerTxt}>✝ Que a sabedoria seja sua espada ✝</Text>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001a33',
  },
  scroll: {
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 30,
    marginBottom: 24,
  },
  title: {
    color: 'rgba(255,215,0,0.7)',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 4,
    textTransform: 'uppercase',
  },

  // WINNER CARD
  winnerCard: {
    width: '100%',
    backgroundColor: '#0d1f0d',
    borderRadius: 28,
    borderWidth: 2,
    borderColor: 'rgba(255,215,0,0.4)',
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
    marginBottom: 20,
    position: 'relative',
    overflow: 'hidden',
    elevation: 16,
    shadowColor: '#ffd700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  glowBehind: {
    position: 'absolute',
    top: 20,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,215,0,0.05)',
  },
  championLabel: {
    color: '#ffd700',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 4,
    marginTop: 16,
    opacity: 0.9,
  },
  winnerName: {
    fontSize: 46,
    color: '#fff',
    fontWeight: '900',
    textAlign: 'center',
    marginVertical: 8,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(255,215,0,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,152,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,152,0,0.4)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 30,
    marginTop: 12,
  },
  streakTxt: {
    color: '#ff9800',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 1,
  },
  soloHits: {
    fontSize: 64,
    color: '#fff',
    fontWeight: '900',
    marginTop: 6,
    textShadowColor: 'rgba(255,215,0,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  soloHitsTotal: {
    fontSize: 34,
    color: 'rgba(255,255,255,0.45)',
    fontWeight: '900',
  },
  soloHitsLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 4,
    marginTop: -4,
  },
  soloMsg: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 20,
  },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,215,0,0.12)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.4)',
    marginTop: 8,
  },
  pointsTxt: {
    color: '#ffd700',
    fontWeight: '900',
    fontSize: 18,
    letterSpacing: 2,
  },

  // RANKING
  rankCard: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.12)',
    padding: 20,
    marginBottom: 24,
  },
  rankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  rankTitle: {
    color: 'rgba(255,215,0,0.7)',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  rankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    gap: 10,
  },
  rankMedal: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankPos: {
    color: 'rgba(255,255,255,0.4)',
    fontWeight: '900',
    fontSize: 14,
    width: 24,
  },
  rankName: {
    flex: 1,
    color: 'rgba(255,255,255,0.7)',
    fontSize: 17,
    fontWeight: '600',
  },
  rankScoreBadge: { alignItems: 'flex-end' },
  rankScore: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 20,
    fontWeight: '900',
  },
  rankPts: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 10,
    letterSpacing: 1,
  },

  // VERSÍCULO
  verseCard: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.12)',
    padding: 18,
    marginBottom: 24,
  },
  verseText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    lineHeight: 21,
    fontStyle: 'italic',
  },
  verseRef: {
    color: '#ffd700',
    fontSize: 12,
    fontWeight: '900',
    marginTop: 10,
    letterSpacing: 1,
  },

  // REVISÃO FINAL
  reviewCard: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.12)',
    padding: 20,
    marginBottom: 24,
  },
  reviewItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  reviewQuestion: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  reviewAnswer: {
    color: '#4caf50',
    fontSize: 14,
    fontWeight: '900',
  },

  // BOTÃO
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    backgroundColor: '#ffd700',
    paddingVertical: 20,
    borderRadius: 16,
    borderBottomWidth: 5,
    borderBottomColor: '#b8860b',
    elevation: 12,
    shadowColor: '#ffd700',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    marginBottom: 24,
  },
  btnTxt: {
    color: '#001a33',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  footerTxt: {
    color: 'rgba(255,255,255,0.25)',
    fontSize: 12,
    letterSpacing: 1,
    fontStyle: 'italic',
  },
});
