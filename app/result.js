import { useReducedMotion } from '../hooks/useReducedMotion';
import { colors as c, page } from '../constants/theme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated, Easing, Share, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useInterstitialAd } from '../hooks/useInterstitialAd';
import { saveDailyCompletion } from '../constants/progress';
import { scheduleAllNotifications } from '../hooks/useDailyVerseNotification';
import { getVerseOfTheDay } from '../constants/verses';
import StreakBadge from '../components/StreakBadge';
import { buildDailyShareText, parseResults } from '../constants/share';

const MEDALS = [
  { color: c.gold, borderColor: c.goldDark, icon: 'crown',  size: 26 },
  { color: '#c0c0c0', borderColor: '#888',    icon: 'medal',  size: 22 },
  { color: '#cd7f32', borderColor: '#7a4a00', icon: 'medal',  size: 20 },
];

export default function Result() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { teams: t, missed: m, total: tot, daily, day, results } = useLocalSearchParams();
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
    pct === 1 ? { icon: 'crown', color: c.gold, msg: 'Perfeito! Gabaritou o desafio.' }
    : pct >= 0.7 ? { icon: 'medal', color: c.gold, msg: 'Muito bem! Quase lá.' }
    : pct >= 0.4 ? { icon: 'book-open', color: '#c0c0c0', msg: 'Bom começo — siga estudando!' }
    : { icon: 'seedling', color: c.mint, msg: 'Todo mestre já foi aprendiz.' };

  const reducedMotion = useReducedMotion();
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
  }, [daily, hits, winner.score]);

  useEffect(() => {
    if (reducedMotion) {
      fadeAnim.setValue(1); scaleAnim.setValue(1); slideAnim.setValue(0); crownAnim.setValue(0);
      return;
    }
    const entrance = Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
      ]),
    ]);
    entrance.start();

    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(crownAnim, { toValue: -8, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(crownAnim, { toValue: 0,  duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    float.start();
    return () => { entrance.stop(); float.stop(); };
  }, [reducedMotion, crownAnim, fadeAnim, scaleAnim, slideAnim]);

  useEffect(() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }, []);

  const restart = () => showAd(() => router.replace('/setup'));

  // Só o Desafio do Dia é compartilhável: são as mesmas perguntas para
  // todo mundo, então quem recebe pode jogar e comparar.
  const dailyResults = daily ? parseResults(results) : [];
  const canShare = dailyResults.length > 0;
  const shareResult = async () => {
    const message = buildDailyShareText({ dayKey: day, results: dailyResults, streak: streak ?? 0 });
    try {
      await Share.share({ message });
    } catch {
      Alert.alert('Não foi possível compartilhar', 'Tente novamente em alguns instantes.');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>

        {/* Título */}
        <Animated.View style={[styles.titleRow, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <MaterialCommunityIcons name="sword" size={18} color="rgba(245,199,107,0.5)" />
          <Text style={styles.title}>{isSolo ? 'DESAFIO CONCLUÍDO' : 'BATALHA ENCERRADA'}</Text>
          <MaterialCommunityIcons name="sword" size={18} color="rgba(245,199,107,0.5)" style={{ transform: [{ scaleX: -1 }] }} />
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
              color={isSolo ? soloFeedback.color : c.gold}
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

        {canShare && (
          <Animated.View style={{ width: '100%', opacity: fadeAnim }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Compartilhar resultado do Desafio do Dia"
              style={styles.shareBtn}
              onPress={shareResult}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="share-variant" size={20} color={c.gold} style={{ marginRight: 10 }} />
              <Text style={styles.shareTxt}>Desafiar alguém</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Ranking */}
        {sorted.length > 1 && (
          <Animated.View style={[styles.rankCard, { opacity: fadeAnim }]}>
            <View style={styles.rankHeader}>
              <FontAwesome5 name="list-ol" size={14} color="#ffd700" />
              <Text style={styles.rankTitle}>CLASSIFICAÇÃO FINAL</Text>
            </View>

            {sorted.map((team, index) => {
              const medal = MEDALS[index] || { color: c.muted, borderColor: '#333', icon: 'circle', size: 14 };
              return (
                <View key={team.id} style={styles.rankItem}>
                  <View style={[styles.rankMedal, { backgroundColor: medal.color + '22', borderColor: medal.borderColor }]}>
                    <FontAwesome5 name={medal.icon} size={medal.size} color={medal.color} />
                  </View>
                  <Text style={[styles.rankPos, index === 0 && { color: c.gold }]}>{index + 1}º</Text>
                  <Text style={[styles.rankName, index === 0 && { color: '#fff', fontWeight: '900' }]} numberOfLines={1}>
                    {team.name}
                  </Text>
                  <View style={styles.rankScoreBadge}>
                    <Text style={[styles.rankScore, index === 0 && { color: c.gold }]}>{team.score}</Text>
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
              <Text style={styles.rankTitle}>PARA APRENDER AINDA MAIS</Text>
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
        <TouchableOpacity accessibilityRole="button" style={styles.btn} onPress={restart} activeOpacity={0.85}>
          <MaterialCommunityIcons name="sword-cross" size={24} color="#001a33" style={{ marginRight: 10 }} />
          <Text style={styles.btnTxt}>Jogar novamente</Text>
        </TouchableOpacity>

        <TouchableOpacity accessibilityRole="button" onPress={() => router.replace('/')} style={styles.homeBtn}><Text style={styles.homeText}>Voltar ao início</Text></TouchableOpacity>

        <Text style={styles.footerTxt}>✝ Que a sabedoria seja sua espada ✝</Text>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.background,
  },
  scroll: {
    ...page,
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
    flexShrink: 1,
    textAlign: 'center',
    color: c.gold,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },

  // WINNER CARD
  winnerCard: {
    width: '100%',
    backgroundColor: c.surface,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: 'rgba(245,199,107,0.4)',
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
    marginBottom: 20,
    position: 'relative',
    overflow: 'hidden',
    elevation: 3,
    shadowColor: c.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
  },
  glowBehind: {
    position: 'absolute',
    top: 20,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(245,199,107,0.05)',
  },
  championLabel: {
    color: c.gold,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 16,
    opacity: 0.9,
  },
  winnerName: {
    fontSize: 32,
    color: '#fff',
    fontWeight: '900',
    textAlign: 'center',
    marginVertical: 8,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(245,199,107,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 0,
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
    textShadowColor: 'rgba(245,199,107,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 0,
  },
  soloHitsTotal: {
    fontSize: 34,
    color: 'rgba(255,255,255,0.45)',
    fontWeight: '900',
  },
  soloHitsLabel: {
    color: c.muted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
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
    backgroundColor: '#2B3C55',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(245,199,107,0.4)',
    marginTop: 8,
  },
  pointsTxt: {
    color: c.gold,
    fontWeight: '900',
    fontSize: 18,
    letterSpacing: 2,
  },

  // RANKING
  rankCard: {
    width: '100%',
    backgroundColor: c.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#2B3C55',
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
    flexShrink: 1,
    color: c.gold,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.7,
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
    color: c.muted,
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
    color: c.muted,
    fontSize: 10,
    letterSpacing: 1,
  },

  // VERSÍCULO
  verseCard: {
    width: '100%',
    backgroundColor: c.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2B3C55',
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
    color: c.gold,
    fontSize: 12,
    fontWeight: '900',
    marginTop: 10,
    letterSpacing: 1,
  },

  // REVISÃO FINAL
  reviewCard: {
    width: '100%',
    backgroundColor: c.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#2B3C55',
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
    color: c.mint,
    fontSize: 14,
    fontWeight: '900',
  },

  // BOTÃO
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    backgroundColor: c.gold,
    paddingVertical: 20,
    borderRadius: 16,
    borderBottomWidth: 5,
    borderBottomColor: c.goldDark,
    elevation: 3,
    shadowColor: c.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    marginBottom: 24,
  },
  btnTxt: {
    color: c.background,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: c.gold,
    marginBottom: 24,
  },
  shareTxt: { color: c.gold, fontSize: 17, fontWeight: '900', letterSpacing: 0.5 },
  homeBtn: { minHeight: 48, padding: 14, marginBottom: 14 },
  homeText: { color: c.text, fontSize: 16, fontWeight: '600' },
  footerTxt: {
    color: 'rgba(255,255,255,0.25)',
    fontSize: 12,
    letterSpacing: 1,
    fontStyle: 'italic',
  },
});
