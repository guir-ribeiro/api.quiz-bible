import { useReducedMotion } from '../hooks/useReducedMotion';
import { colors as c, page } from '../constants/theme';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated, Easing, Alert, Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useInterstitialAd } from '../hooks/useInterstitialAd';
import { useReviewPrompt } from '../hooks/useReviewPrompt';
import { isGoodResult } from '../constants/reviewPrompt';
import { DAILY_POINTS_GOAL, MIN_QUESTIONS_FOR_STREAK, recordGame } from '../constants/progress';
import { scheduleAllNotifications } from '../hooks/useDailyVerseNotification';
import { getVerseOfTheDay } from '../constants/verses';
import StreakBadge from '../components/StreakBadge';
import DailyGoal from '../components/DailyGoal';
import { answerText, promptText } from '../constants/questionTypes';
import { buildDailyShareText, buildGroupShareText, buildSoloShareText, DOWNLOAD_URL, parseResults, rankPositions } from '../constants/share';
import { buildChallengeReplyText, buildChallengeShareText, buildChallengeUrl } from '../constants/challenge';
import { shareMessage } from '../constants/shareMessage';
import ChallengeScoreCard from '../components/ChallengeScoreCard';
import { parseJsonParam } from '../constants/params';
import ResultStoryCard from '../components/ResultStoryCard';

const OTHER_PLACE = { color: c.muted, borderColor: '#333', icon: 'circle', size: 14 };
const MEDALS = [
  { color: c.gold, borderColor: c.goldDark, icon: 'crown',  size: 26 },
  { color: '#c0c0c0', borderColor: '#888',    icon: 'medal',  size: 22 },
  { color: '#cd7f32', borderColor: '#7a4a00', icon: 'medal',  size: 20 },
];

export default function Result() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { teams: t, missed: m, total: tot, daily, day, results, seed, ids, bestCombo: bestComboParam, challenge: challengeParam } = useLocalSearchParams();
  const { showAd } = useInterstitialAd();
  const [streak, setStreak] = useState(null);
  const [shareNotice, setShareNotice] = useState('');
  const [goal, setGoal] = useState(null); // { points, gained, justMet } depois de salvar

  const sorted = useMemo(
    () => [...parseJsonParam(t, [])].sort((a, b) => b.score - a.score),
    [t],
  );
  const missedQuestions = useMemo(() => parseJsonParam(m, []), [m]);
  const winner = sorted[0] ?? { score: 0 };
  const isSolo = sorted.length === 1;
  // Empate no topo: ninguém é coroado sozinho.
  const leaders = sorted.filter((team) => team.score === winner.score);
  const isTie = !isSolo && leaders.length > 1;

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

  useReviewPrompt({ enabled: sorted.length > 0, goodResult: isGoodResult({ isSolo, hits, total: totalQuestions }) });

  const reducedMotion = useReducedMotion();
  const crownAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const slideAnim = useRef(new Animated.Value(-30)).current;

  // Registra a partida uma única vez: pontos da meta diária sempre; dia
  // jogado se for o Desafio do Dia ou tiver MIN_QUESTIONS_FOR_STREAK perguntas.
  // Em grupo, a meta é do aparelho: somam-se os pontos de todos os times.
  const countsForStreak = !!daily || totalQuestions >= MIN_QUESTIONS_FOR_STREAK;
  const gamePoints = isSolo ? winner.score : sorted.reduce((sum, team) => sum + team.score, 0);
  const recordRef = useRef(null);
  useEffect(() => {
    if (sorted.length === 0) return;
    let alive = true;
    recordRef.current ??= recordGame({ daily: !!daily, countsForStreak, hits, score: winner.score, points: gamePoints });
    recordRef.current.then((p) => {
      if (!alive || !p) return;
      setGoal({
        points: p.pointsToday,
        gained: gamePoints,
        justMet: p.pointsToday >= DAILY_POINTS_GOAL && p.pointsToday - gamePoints < DAILY_POINTS_GOAL,
      });
      if (!countsForStreak) return;
      setStreak(p.currentStreak);
      // Refaz a fila: cancela o lembrete desta noite (já jogou) e atualiza
      // o texto dos próximos com a sequência nova.
      scheduleAllNotifications();
    });
    return () => { alive = false; };
  }, [countsForStreak, daily, hits, winner.score, gamePoints, sorted.length]);
  const bestCombo = Number(bestComboParam) || 0;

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

  // dismissTo volta pela pilha em vez de empilhar telas novas: o "voltar"
  // do Android depois disso não cai numa partida já encerrada.
  const goHome = () => router.dismissTo('/');
  const restart = () => showAd(() => { router.dismissTo('/'); router.push('/setup'); });

  // Quem chegou aqui aceitando o desafio de alguém (app/desafio.js).
  const challenge = useMemo(() => parseJsonParam(challengeParam, null), [challengeParam]);
  const challengeIds = typeof ids === 'string' && ids ? ids.split('.').map(Number) : [];
  const canChallengeFriend = isSolo && !daily && !challenge && seed && challengeIds.length > 0;

  // Um jeito de compartilhar para cada situação:
  //  - Desafio do Dia: mesmas perguntas para todo mundo → "consegue mais?"
  //  - Partida livre sozinho: link com as mesmas perguntas para um amigo
  //  - Resposta a um desafio: o placar contra quem desafiou + revanche
  //  - Partida em grupo: o placar da família
  const shareVariant = daily ? 'daily' : challenge ? 'reply' : isSolo ? 'solo' : 'group';
  const answerGrid = parseResults(results);
  const ranking = sorted.map(({ name, score }) => ({ name, score }));
  const positions = rankPositions(ranking);
  const canShare = shareVariant !== 'daily' || answerGrid.length > 0;
  const shareLabel = {
    daily: 'Desafiar alguém',
    solo: canChallengeFriend ? 'Desafiar um amigo' : 'Compartilhar resultado',
    reply: `Contar para ${challenge?.name || 'quem te desafiou'}`,
    group: 'Compartilhar placar',
  }[shareVariant];

  const buildShareText = () => {
    switch (shareVariant) {
      case 'daily':
        return buildDailyShareText({ dayKey: day, results: answerGrid, streak: streak ?? 0 });
      case 'reply':
        return buildChallengeReplyText({ challengerName: challenge.name, challengerHits: challenge.hits, hits, total: totalQuestions, downloadUrl: DOWNLOAD_URL });
      case 'solo':
        return canChallengeFriend
          ? buildChallengeShareText({ url: buildChallengeUrl({ ids: challengeIds, seed: Number(seed), name: winner.name === 'Você' ? '' : winner.name, hits, total: totalQuestions }), hits, total: totalQuestions })
          : buildSoloShareText({ hits, total: totalQuestions });
      default:
        return buildGroupShareText({ ranking });
    }
  };

  const shareResult = async () => {
    const outcome = await shareMessage(buildShareText());
    if (outcome === 'copied') setShareNotice('Mensagem copiada. Cole no WhatsApp para enviar.');
    else if (outcome === 'failed') Alert.alert('Não foi possível compartilhar', 'Tente novamente em alguns instantes.');
  };

  // Imagem 9:16 para os Stories. O cartão fica renderizado fora da tela e
  // é capturado em 1080×1920, como o cartão do versículo (app/verse.js).
  // Na web não há captura nem compartilhamento de arquivo, então o botão some.
  const storyRef = useRef(null);
  const [storyBusy, setStoryBusy] = useState(false);
  const canShareStory = canShare && Platform.OS !== 'web';
  const shareStory = async () => {
    if (storyBusy) return;
    setStoryBusy(true);
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('sharing unavailable');
      const uri = await captureRef(storyRef, { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1920 });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Postar nos Stories' });
    } catch (error) {
      if (error?.message !== 'User did not share') Alert.alert('Não foi possível criar a imagem', 'Tente novamente em alguns instantes.');
    } finally {
      setStoryBusy(false);
    }
  };

  // Aberta sem partida (link direto, página recarregada na web).
  if (sorted.length === 0) return <Redirect href="/" />;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>

        {/* Título */}
        <Animated.View style={[styles.titleRow, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <MaterialCommunityIcons name="sword" size={18} color="rgba(245,199,107,0.5)" />
          <Text style={styles.title}>{isSolo ? 'DESAFIO CONCLUÍDO' : 'BATALHA ENCERRADA'}</Text>
          <MaterialCommunityIcons name="sword" size={18} color="rgba(245,199,107,0.5)" style={{ transform: [{ scaleX: -1 }] }} />
        </Animated.View>

        {/* No solo a sequência já aparece em destaque dentro do card;
            em grupo, o selo compacto basta. */}
        {!isSolo && <StreakBadge value={streak} style={{ marginBottom: 18 }} />}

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

              {bestCombo >= 3 && (
                <View style={styles.comboBadge}>
                  <MaterialCommunityIcons name="lightning-bolt" size={16} color={c.gold} />
                  <Text style={styles.comboTxt}>{bestCombo} ACERTOS SEGUIDOS</Text>
                </View>
              )}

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
              <Text style={styles.championLabel}>{isTie ? '★  EMPATE NO TOPO  ★' : '★  GRANDE CAMPEÃO  ★'}</Text>
              <Text style={styles.winnerName} numberOfLines={2} adjustsFontSizeToFit>
                {leaders.map((team) => team.name).join(' e ')}
              </Text>

              <View style={styles.pointsBadge}>
                <MaterialCommunityIcons name="sword-cross" size={16} color="#ffd700" style={{ marginRight: 6 }} />
                <Text style={styles.pointsTxt}>{winner.score} PONTOS</Text>
              </View>
            </>
          )}
        </Animated.View>

        {goal && (
          <Animated.View style={{ width: '100%', opacity: fadeAnim, marginBottom: 16 }}>
            <DailyGoal points={goal.points} goal={DAILY_POINTS_GOAL} gained={goal.gained} justMet={goal.justMet} />
          </Animated.View>
        )}

        {challenge && (
          <Animated.View style={{ width: '100%', opacity: fadeAnim }}>
            <ChallengeScoreCard playerName={winner.name} hits={hits} challenger={challenge} />
            {/* Quem aceitou pelo navegador ainda não tem o app: a revanche é o convite. */}
            {Platform.OS === 'web' && (
              <TouchableOpacity accessibilityRole="link" style={[styles.btn, styles.revengeBtn]} onPress={() => router.push('/baixar')} activeOpacity={0.85}>
                <MaterialCommunityIcons name="download" size={22} color="#001a33" style={{ marginRight: 10 }} />
                <Text style={styles.btnTxt}>Baixar o app e pedir revanche</Text>
              </TouchableOpacity>
            )}
          </Animated.View>
        )}

        {canShare && (
          <Animated.View style={{ width: '100%', opacity: fadeAnim }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={shareLabel}
              style={styles.shareBtn}
              onPress={shareResult}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="share-variant" size={20} color={c.gold} style={{ marginRight: 10 }} />
              <Text style={styles.shareTxt}>{shareLabel}</Text>
            </TouchableOpacity>
            {!!shareNotice && <Text style={styles.shareNotice}>{shareNotice}</Text>}
            {canShareStory && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Criar imagem do resultado para os Stories"
                style={styles.storyBtn}
                onPress={shareStory}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="image-outline" size={18} color={c.text} style={{ marginRight: 8 }} />
                <Text style={styles.storyTxt}>{storyBusy ? 'Preparando imagem…' : 'Imagem para os Stories'}</Text>
              </TouchableOpacity>
            )}
          </Animated.View>
        )}

        {/* Cartão dos Stories: fora da tela, só existe para ser capturado */}
        {canShareStory && (
          <View pointerEvents="none" style={styles.offscreen} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <ResultStoryCard
              ref={storyRef}
              variant={shareVariant === 'reply' ? 'solo' : shareVariant}
              dayKey={day}
              results={answerGrid}
              streak={streak ?? 0}
              hits={hits}
              total={totalQuestions}
              ranking={ranking}
            />
          </View>
        )}

        {/* Ranking */}
        {sorted.length > 1 && (
          <Animated.View style={[styles.rankCard, { opacity: fadeAnim }]}>
            <View style={styles.rankHeader}>
              <FontAwesome5 name="list-ol" size={14} color="#ffd700" />
              <Text style={styles.rankTitle}>CLASSIFICAÇÃO FINAL</Text>
            </View>

            {sorted.map((team, index) => {
              // Empatados dividem a posição (e a medalha).
              const position = positions[index];
              const medal = MEDALS[position] || OTHER_PLACE;
              const isTop = position === 0;
              return (
                <View key={team.id} style={styles.rankItem}>
                  <View style={[styles.rankMedal, { backgroundColor: medal.color + '22', borderColor: medal.borderColor }]}>
                    <FontAwesome5 name={medal.icon} size={medal.size} color={medal.color} />
                  </View>
                  <Text style={[styles.rankPos, isTop && { color: c.gold }]}>{position + 1}º</Text>
                  <Text style={[styles.rankName, isTop && { color: '#fff', fontWeight: '900' }]} numberOfLines={1}>
                    {team.name}
                  </Text>
                  <View style={styles.rankScoreBadge}>
                    <Text style={[styles.rankScore, isTop && { color: c.gold }]}>{team.score}</Text>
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
                <Text style={styles.reviewQuestion}>{promptText(q)}</Text>
                <Text style={styles.reviewAnswer}>✓ {answerText(q)}</Text>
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

        <TouchableOpacity accessibilityRole="button" onPress={goHome} style={styles.homeBtn}><Text style={styles.homeText}>Voltar ao início</Text></TouchableOpacity>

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
  comboBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  comboTxt: { color: c.gold, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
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
    marginBottom: 10,
  },
  shareTxt: { color: c.gold, fontSize: 17, fontWeight: '900', letterSpacing: 0.5 },
  storyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 48, marginBottom: 20 },
  storyTxt: { color: c.text, fontSize: 15, fontWeight: '700' },
  offscreen: { position: 'absolute', left: -10000, top: 0 },
  shareNotice: { color: c.mint, fontSize: 13, textAlign: 'center', marginTop: -8, marginBottom: 14 },
  revengeBtn: { marginTop: 0, marginBottom: 16 },
  homeBtn: { minHeight: 48, padding: 14, marginBottom: 14 },
  homeText: { color: c.text, fontSize: 16, fontWeight: '600' },
  footerTxt: {
    color: 'rgba(255,255,255,0.25)',
    fontSize: 12,
    letterSpacing: 1,
    fontStyle: 'italic',
  },
});
