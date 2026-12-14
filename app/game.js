import { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors as c, page } from '../constants/theme';
import { shuffle } from '../constants/random';
import { parseJsonParam } from '../constants/params';
import { preloadInterstitialAd } from '../hooks/useInterstitialAd';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSounds } from '../hooks/useSounds';
import FeedbackModal from '../components/game/FeedbackModal';
import QuitModal from '../components/game/QuitModal';
import TimerDisplay from '../components/game/TimerDisplay';

const TURN_SECONDS = 20;
const POINTS_BY_DIFFICULTY = { easy: 10, medium: 20, hard: 30 };
const DIFFICULTY_LABELS = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };
const DIFFICULTY_COLORS = { easy: c.mint, medium: '#ff9800', hard: c.danger };
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const LAST_QUESTION_MULTIPLIER = 2;

// Quem erra passa a vez; cada roubo vale menos: 100% → 75% → 50%.
const STEAL_MULTIPLIERS = [1, 0.75, 0.5];
const MAX_STEALS = STEAL_MULTIPLIERS.length - 1;

// Quanto tempo o aviso de acerto/erro fica na tela antes de seguir.
const FEEDBACK_MS = 2500;
const SKIP_FEEDBACK_MS = 2000;

export default function Game() {
  const { play } = useSounds();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { teams: teamsParam, questions: questionsParam, daily, day, seed, challenge } = useLocalSearchParams();

  // Os parâmetros são lidos uma vez só: a ordem dos times é sorteada no
  // início e não pode mudar a cada renderização.
  const [qs] = useState(() => parseJsonParam(questionsParam, []));
  const [teams, setTeams] = useState(() => shuffle(parseJsonParam(teamsParam, [])));
  const [questionIndex, setQuestionIndex] = useState(0);
  const [originalTeam, setOriginalTeam] = useState(0); // quem começou a pergunta
  const [currentTeam, setCurrentTeam] = useState(0);   // quem responde agora
  const [stealCount, setStealCount] = useState(0);     // 0 = original, 1 = 1º roubo, 2 = 2º roubo
  const [time, setTime] = useState(TURN_SECONDS);
  const [answered, setAnswered] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [feedbackType, setFeedbackType] = useState(null);
  const [gainedPoints, setGainedPoints] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [quitting, setQuitting] = useState(false);

  // Os avisos seguem para a próxima etapa depois de um setTimeout, que
  // enxerga o estado do momento em que foi criado. Por isso o placar mais
  // recente e o timer pendente ficam em refs.
  const teamsRef = useRef(teams);
  const pendingTimerRef = useRef(null);
  const missedQuestionsRef = useRef([]); // perguntas que ninguém acertou (revisão final)
  const resultsRef = useRef('');         // '1' acerto / '0' ninguém acertou, na ordem

  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { preloadInterstitialAd(); }, []);

  // Sair da tela (voltar, desistir) cancela o aviso pendente, senão ele
  // ainda navegaria para o resultado depois.
  useEffect(() => () => clearTimeout(pendingTimerRef.current), []);

  useEffect(() => {
    if (reducedMotion) { cardAnim.setValue(1); return; }
    cardAnim.setValue(0);
    Animated.timing(cardAnim, {
      toValue: 1,
      duration: 350,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    return () => cardAnim.stopAnimation();
  }, [questionIndex, cardAnim, reducedMotion]);

  const qCurrent = qs[questionIndex];
  const isLast = questionIndex === qs.length - 1;
  const isSolo = teams.length === 1;
  const diffColor = DIFFICULTY_COLORS[qCurrent?.difficulty];
  // Sozinho não há de quem roubar; em grupo, até MAX_STEALS roubos
  // (com 2 times a vez volta para quem começou, valendo 50%).
  const stealsAllowed = isSolo ? 0 : MAX_STEALS;

  const stealMultiplier = STEAL_MULTIPLIERS[stealCount];
  const currentPoints = Math.round(
    (POINTS_BY_DIFFICULTY[qCurrent?.difficulty] || 0)
    * (isLast ? LAST_QUESTION_MULTIPLIER : 1)
    * stealMultiplier,
  );

  const schedule = (action, delay) => {
    clearTimeout(pendingTimerRef.current);
    pendingTimerRef.current = setTimeout(action, delay);
  };

  const addPoints = (teamIndex, pts) => {
    const next = teamsRef.current.map((team, i) => (i === teamIndex ? { ...team, score: team.score + pts } : team));
    teamsRef.current = next;
    setTeams(next);
  };

  const showFeedback = (type, pts, nextAction, delay = FEEDBACK_MS) => {
    setFeedbackType(type);
    setGainedPoints(pts);
    setAnswered(true);
    setModalVisible(true);
    schedule(() => { setModalVisible(false); nextAction(); }, delay);
  };

  const finishGame = () => {
    router.replace({
      pathname: '/result',
      params: {
        teams: JSON.stringify(teamsRef.current),
        missed: JSON.stringify(missedQuestionsRef.current),
        total: String(qs.length),
        results: resultsRef.current,
        ...(daily ? { daily: '1', day } : {}),
        // Para o link "Desafie um amigo" (partida livre) e para comparar o
        // placar de quem aceitou um desafio.
        ...(seed ? { seed, ids: qs.map((q) => q.id).join('.') } : {}),
        ...(challenge ? { challenge } : {}),
      },
    });
  };

  const startTurn = (teamIndex) => {
    setCurrentTeam(teamIndex);
    setTime(TURN_SECONDS);
    setAnswered(false);
    setSelectedOption(null);
  };

  const goToNextQuestion = () => {
    if (isLast) { finishGame(); return; }
    const nextOriginal = (originalTeam + 1) % teams.length;
    setQuestionIndex((i) => i + 1);
    setOriginalTeam(nextOriginal);
    setStealCount(0);
    startTurn(nextOriginal);
  };

  // Ninguém acertou: a pergunta vai para a revisão final.
  const skipQuestion = () => {
    missedQuestionsRef.current = [...missedQuestionsRef.current, qCurrent];
    resultsRef.current += '0';
    play('boo'); // vaia coletiva, não dirigida a um jogador
    showFeedback('skip', 0, goToNextQuestion, SKIP_FEEDBACK_MS);
  };

  // Erro ou tempo esgotado: o próximo time rouba a vez, se ainda puder.
  const passTurnOrSkip = () => {
    if (stealCount >= stealsAllowed) { skipQuestion(); return; }
    setStealCount((n) => n + 1);
    startTurn((currentTeam + 1) % teams.length);
  };

  const handleTimeout = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    // Buzzer aqui, não vaia: a vaia fica para quando ninguém acerta
    // (senão tocaria duas vezes seguidas quando a pergunta é pulada).
    play('wrong');
    showFeedback('timeout', 0, passTurnOrSkip);
  };

  const answer = (idx) => {
    if (answered || modalVisible) return;
    setSelectedOption(idx);

    if (idx === qCurrent.correct) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      play('correct');
      resultsRef.current += '1';
      addPoints(currentTeam, currentPoints);
      showFeedback('correct', currentPoints, goToNextQuestion);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      play('wrong');
      showFeedback('wrong', 0, passTurnOrSkip);
    }
  };

  // Desistir pede confirmação, e o cronômetro pausa enquanto a pessoa decide.
  const requestQuit = () => {
    if (answered || modalVisible) return;
    setQuitting(true);
  };

  const quit = () => {
    clearTimeout(pendingTimerRef.current);
    setQuitting(false);
    router.dismissTo('/');
  };

  // Funções recriadas a cada renderização, lidas pelos efeitos abaixo
  // sem precisar reinstalar listener ou timer.
  const latest = useRef({});
  useEffect(() => { latest.current = { handleTimeout, requestQuit }; });

  // O "voltar" do Android abre a confirmação em vez de sair direto.
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current.requestQuit?.();
      return true;
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!qs.length || answered || modalVisible || quitting) return undefined;
    if (time === 0) { latest.current.handleTimeout(); return undefined; }
    const timer = setTimeout(() => setTime((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [time, answered, modalVisible, quitting, qs.length]);

  // Aberta sem partida (link direto, recarregar a página na web): volta ao início.
  if (qs.length === 0 || teams.length === 0) return <Redirect href="/" />;

  const cardTranslateY = cardAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 }]}>

      <FeedbackModal
        visible={modalVisible}
        type={feedbackType}
        pts={gainedPoints}
        teamName={teams[currentTeam]?.name}
        isSolo={isSolo}
      />

      <QuitModal
        visible={quitting}
        onContinue={() => setQuitting(false)}
        onQuit={quit}
      />

      <ScrollView contentContainerStyle={styles.gameContent} showsVerticalScrollIndicator={false}>
      {/* TOP BAR */}
      <View style={styles.topBar}>
        <TimerDisplay time={time} play={play} />

        <View style={styles.turnInfo}>
          <Text style={styles.turnLabel}>{isSolo ? 'JOGANDO COMO' : 'VEZ DE'}</Text>
          <Text style={styles.turnName} numberOfLines={1}>{teams[currentTeam]?.name}</Text>
          {stealCount > 0 && (
            <View style={styles.stealBadge}>
              <MaterialCommunityIcons name="sword" size={10} color="#fff" />
              <Text style={styles.stealTxt}>
                {' '}ROUBO • {Math.round(stealMultiplier * 100)}%
              </Text>
            </View>
          )}
        </View>

        <View style={styles.rightCol}>
          <TouchableOpacity
            style={styles.quitBtn}
            accessibilityRole="button" accessibilityLabel="Sair da partida"
            onPress={requestQuit}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="close" size={16} color="rgba(255,255,255,0.5)" />
          </TouchableOpacity>

          <View style={styles.progressBadge}>
            <Text style={styles.progressTxt}>{questionIndex + 1}</Text>
            <Text style={styles.progressSep}>/</Text>
            <Text style={styles.progressTotal}>{qs.length}</Text>
          </View>
        </View>
      </View>

      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: qs.length, now: questionIndex + 1 }} style={styles.roundTrack}>
        <View style={[styles.roundFill, { width: `${((questionIndex + 1) / qs.length) * 100}%` }]} />
      </View>
      {/* PLACAR */}
      <View style={styles.scoreRow}>
        {teams.map((team, idx) => (
          <View key={team.id} style={[styles.scoreItem, idx === currentTeam && styles.scoreItemActive]}>
            {idx === currentTeam && (
              <FontAwesome5 name="shield-alt" size={10} color="#ffd700" style={{ marginBottom: 2 }} />
            )}
            <Text style={[styles.scoreName, idx === currentTeam && styles.scoreNameActive]} numberOfLines={1}>
              {team.name}
            </Text>
            <Text style={[styles.scorePoints, idx === currentTeam && styles.scorePointsActive]}>
              {team.score}
            </Text>
            <Text style={styles.scorePts}>pts</Text>
          </View>
        ))}
      </View>

      {/* CARD DA PERGUNTA */}
      <Animated.View style={[styles.questionCard, { opacity: cardAnim, transform: [{ translateY: cardTranslateY }] }]}>

        {/* Meta */}
        <View style={styles.questionMeta}>
          <View style={[styles.diffBadge, { backgroundColor: diffColor + '33', borderColor: diffColor }]}>
            <Text style={[styles.diffTxt, { color: diffColor }]}>
              {DIFFICULTY_LABELS[qCurrent.difficulty]}
            </Text>
          </View>

          {/* Badge de pontos em disputa */}
          <View style={styles.pointsBadge}>
            <FontAwesome5 name="coins" size={10} color="#ffd700" />
            <Text style={styles.pointsTxt}> {currentPoints} PTS</Text>
          </View>

          {isLast && (
            <View style={styles.lastBadge}>
              <FontAwesome5 name="star" size={10} color="#ffd700" />
              <Text style={styles.lastTxt}> DOBRADOS!</Text>
            </View>
          )}
        </View>

        {/* Pergunta */}
        <Text style={styles.question}>{qCurrent.question}</Text>

        {/* Opções */}
        <View style={styles.optionsGrid}>
          {qCurrent.options.map((o, i) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.opt,
                answered && i === selectedOption && styles.optSelected,
                answered && styles.optDone,
              ]}
              accessibilityRole="button" accessibilityLabel={`${OPTION_LETTERS[i]}. ${o}`} accessibilityState={{ disabled: answered || modalVisible }}
              onPress={() => answer(i)}
              disabled={answered || modalVisible}
              activeOpacity={0.8}
            >
              <View style={[styles.optLetter, answered && i === selectedOption && styles.optLetterDone]}>
                <Text style={styles.optLetterTxt}>{OPTION_LETTERS[i]}</Text>
              </View>
              <Text style={[styles.optTxt, answered && styles.optTxtDone]}>{o}</Text>
            </TouchableOpacity>
          ))}
        </View>

      </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.background,
    paddingHorizontal: 16,
  },

  gameContent: { ...page, flexGrow: 1, paddingBottom: 10 },
  roundTrack: { height: 5, borderRadius: 3, backgroundColor: c.border, marginBottom: 18, overflow: 'hidden' },
  roundFill: { height: '100%', backgroundColor: c.gold, borderRadius: 3 },
  rightCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  quitBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },

  // TOP BAR
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  turnInfo: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 8,
  },
  turnLabel: {
    fontSize: 10,
    color: c.muted,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  turnName: {
    fontSize: 20,
    color: c.gold,
    fontWeight: '900',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  stealBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.danger,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 3,
  },
  stealTxt: { color: '#fff', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  progressBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'rgba(245,199,107,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245,199,107,0.3)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  progressTxt: { color: c.gold, fontWeight: '900', fontSize: 20 },
  progressSep: { color: c.muted, fontSize: 14, marginHorizontal: 2 },
  progressTotal: { color: c.muted, fontSize: 13 },

  // PLACAR
  scoreRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  scoreItem: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 70,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  scoreItemActive: {
    backgroundColor: 'rgba(245,199,107,0.1)',
    borderColor: c.gold,
  },
  scoreName: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 4,
  },
  scoreNameActive: { color: c.gold },
  scorePoints: {
    fontSize: 24,
    color: c.muted,
    fontWeight: '900',
  },
  scorePointsActive: { color: '#fff' },
  scorePts: { fontSize: 9, color: c.muted, letterSpacing: 1 },

  // CARD
  questionCard: {
    flex: 1,
    backgroundColor: c.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#36506C',
    padding: 20,
  },
  questionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 8,
    flexWrap: 'wrap',
  },
  diffBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  diffTxt: { fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245,199,107,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(245,199,107,0.3)',
  },
  pointsTxt: { color: c.gold, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  lastBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2B3C55',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(245,199,107,0.4)',
  },
  lastTxt: { color: c.gold, fontSize: 10, fontWeight: '900', letterSpacing: 1 },

  question: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '700',
    textAlign: 'left',
    lineHeight: 30,
    marginBottom: 20,
    marginTop: 8,
  },

  // OPÇÕES
  optionsGrid: { gap: 10 },
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.elevated,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#36506C',
    elevation: 4,
  },
  optSelected: {
    backgroundColor: '#1a1a1a',
    borderColor: 'rgba(255,255,255,0.15)',
    opacity: 0.6,
  },
  optDone: {
    borderColor: 'rgba(255,255,255,0.08)',
  },
  optLetter: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    flexShrink: 0,
  },
  optLetterDone: { backgroundColor: '#444' },
  optLetterTxt: { color: c.gold, fontWeight: '900', fontSize: 14 },
  optTxt: { flex: 1, fontSize: 15, color: '#fff', fontWeight: '700' },
  optTxtDone: { color: c.muted },
});
