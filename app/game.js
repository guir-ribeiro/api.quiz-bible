import { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors as c, page } from '../constants/theme';
import { shuffle } from '../constants/random';
import { parseJsonParam } from '../constants/params';
import { markSeen } from '../constants/freshQuestions';
import { BLANK, QUESTION_TYPES, answerText, isRightOrder, secondsFor } from '../constants/questionTypes';
import { preloadInterstitialAd } from '../hooks/useInterstitialAd';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSounds } from '../hooks/useSounds';
import FeedbackModal from '../components/game/FeedbackModal';
import QuitModal from '../components/game/QuitModal';
import TimerDisplay from '../components/game/TimerDisplay';

const POINTS_BY_DIFFICULTY = { easy: 10, medium: 20, hard: 30 };
const DIFFICULTY_LABELS = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };
const DIFFICULTY_COLORS = { easy: c.mint, medium: '#ff9800', hard: c.danger };
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const LAST_QUESTION_MULTIPLIER = 2;

// Acertos seguidos do mesmo jogador: a partir do 3º, cada acerto ganha bônus.
// Errar ou deixar o tempo acabar zera a sequência de quem estava respondendo.
const COMBO_BONUS_FROM = 3;
const COMBO_BONUS = 5;

// Quem erra passa a vez; cada roubo vale menos: 100% → 75% → 50%.
const STEAL_MULTIPLIERS = [1, 0.75, 0.5];
const MAX_STEALS = STEAL_MULTIPLIERS.length - 1;

// Quanto tempo o aviso de acerto/erro fica na tela antes de seguir.
const FEEDBACK_MS = 2500;
// Quando o aviso mostra a resposta certa, fica mais tempo para dar para ler.
const REVEAL_FEEDBACK_MS = 4000;

export default function Game() {
  const { play, stop } = useSounds();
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
  const [time, setTime] = useState(() => secondsFor(qs[0]));
  const [answered, setAnswered] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [feedbackType, setFeedbackType] = useState(null);
  const [gainedPoints, setGainedPoints] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [picks, setPicks] = useState([]);    // "coloque em ordem": índices tocados
  const [quitting, setQuitting] = useState(false);
  const [combos, setCombos] = useState({});   // acertos seguidos por time (id → n)
  const [feedbackCombo, setFeedbackCombo] = useState(0);
  const [revealedAnswer, setRevealedAnswer] = useState(null);

  // Os avisos seguem para a próxima etapa depois de um setTimeout, que
  // enxerga o estado do momento em que foi criado. Por isso o placar mais
  // recente e o timer pendente ficam em refs.
  const teamsRef = useRef(teams);
  const pendingTimerRef = useRef(null);
  const missedQuestionsRef = useRef([]); // perguntas que ninguém acertou (revisão final)
  const resultsRef = useRef('');         // '1' acerto / '0' ninguém acertou, na ordem
  const bestComboRef = useRef(0);        // maior sequência de acertos da partida

  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { preloadInterstitialAd(); }, []);

  // Cada pergunta exibida entra no histórico, para as próximas partidas
  // preferirem as que a pessoa ainda não viu.
  const currentId = qs[questionIndex]?.id;
  useEffect(() => { if (currentId != null) markSeen([currentId]); }, [currentId]);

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
  // Verdadeiro ou falso não tem roubo: depois de um erro, só sobra a certa.
  const stealsAllowed = isSolo || qCurrent?.type === 'tf' ? 0 : MAX_STEALS;

  const stealMultiplier = STEAL_MULTIPLIERS[stealCount];
  const currentTeamId = teams[currentTeam]?.id;
  const currentCombo = combos[currentTeamId] || 0;
  // O bônus já aparece no valor em disputa, para o jogador saber o que ganha.
  const comboBonus = currentCombo + 1 >= COMBO_BONUS_FROM ? COMBO_BONUS : 0;
  const currentPoints = Math.round(
    (POINTS_BY_DIFFICULTY[qCurrent?.difficulty] || 0)
    * (isLast ? LAST_QUESTION_MULTIPLIER : 1)
    * stealMultiplier,
  ) + comboBonus;

  const setCombo = (teamId, value) => setCombos((all) => ({ ...all, [teamId]: value }));

  const schedule = (action, delay) => {
    clearTimeout(pendingTimerRef.current);
    pendingTimerRef.current = setTimeout(action, delay);
  };

  const addPoints = (teamIndex, pts) => {
    const next = teamsRef.current.map((team, i) => (i === teamIndex ? { ...team, score: team.score + pts } : team));
    teamsRef.current = next;
    setTeams(next);
  };

  // `reveal` mostra a resposta certa no aviso. Só quando ninguém mais pode
  // responder a pergunta (solo, ou todos os roubos já usados no grupo).
  const showFeedback = (type, pts, nextAction, { delay = FEEDBACK_MS, reveal = false } = {}) => {
    stop('tick');
    setFeedbackType(type);
    setRevealedAnswer(reveal ? answerText(qCurrent) : null);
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
        bestCombo: String(bestComboRef.current),
        ...(daily ? { daily: '1', day } : {}),
        // Para o link "Desafie um amigo" (partida livre) e para comparar o
        // placar de quem aceitou um desafio.
        ...(seed ? { seed, ids: qs.map((q) => q.id).join('.') } : {}),
        ...(challenge ? { challenge } : {}),
      },
    });
  };

  const startTurn = (teamIndex, question = qCurrent) => {
    setCurrentTeam(teamIndex);
    setTime(secondsFor(question));
    setAnswered(false);
    setSelectedOption(null);
    setPicks([]);
  };

  const goToNextQuestion = () => {
    if (isLast) { finishGame(); return; }
    const nextOriginal = (originalTeam + 1) % teams.length;
    setQuestionIndex((i) => i + 1);
    setOriginalTeam(nextOriginal);
    setStealCount(0);
    startTurn(nextOriginal, qs[questionIndex + 1]);
  };

  // Ninguém acertou: a pergunta vai para a revisão final.
  const skipQuestion = () => {
    missedQuestionsRef.current = [...missedQuestionsRef.current, qCurrent];
    resultsRef.current += '0';
    // No solo o aviso de erro já mostrou a resposta: segue direto, sem um
    // segundo aviso nem vaia.
    if (isSolo) { goToNextQuestion(); return; }
    play('boo'); // vaia coletiva, não dirigida a um jogador
    showFeedback('skip', 0, goToNextQuestion, { delay: REVEAL_FEEDBACK_MS, reveal: true });
  };

  // Aviso de erro ou de tempo esgotado. No solo ele já traz a resposta certa;
  // em grupo não, porque o próximo time ainda pode roubar a vez.
  const showMiss = (type) => {
    showFeedback(type, 0, passTurnOrSkip, isSolo ? { delay: REVEAL_FEEDBACK_MS, reveal: true } : {});
  };

  // Erro ou tempo esgotado: o próximo time rouba a vez, se ainda puder.
  const passTurnOrSkip = () => {
    if (stealCount >= stealsAllowed) { skipQuestion(); return; }
    setStealCount((n) => n + 1);
    startTurn((currentTeam + 1) % teams.length);
  };

  const handleTimeout = () => {
    setCombo(currentTeamId, 0);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    // Buzzer aqui, não vaia: a vaia fica para quando ninguém acerta
    // (senão tocaria duas vezes seguidas quando a pergunta é pulada).
    play('wrong');
    showMiss('timeout');
  };

  const answer = (idx) => {
    if (answered || modalVisible) return;
    setSelectedOption(idx);
    resolve(idx === qCurrent.correct);
  };

  // "Coloque em ordem": cada toque numera um item; tocar num item já
  // numerado desfaz dele em diante. Com todos numerados, a resposta vale.
  const pickInOrder = (idx) => {
    if (answered || modalVisible) return;
    const at = picks.indexOf(idx);
    if (at >= 0) { setPicks(picks.slice(0, at)); return; }
    Haptics.selectionAsync();
    const next = [...picks, idx];
    setPicks(next);
    if (next.length === qCurrent.options.length) resolve(isRightOrder(qCurrent, next));
  };

  const resolve = (isRight) => {
    if (isRight) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      play('correct');
      resultsRef.current += '1';
      const combo = currentCombo + 1;
      setCombo(currentTeamId, combo);
      bestComboRef.current = Math.max(bestComboRef.current, combo);
      setFeedbackCombo(combo);
      addPoints(currentTeam, currentPoints);
      showFeedback('correct', currentPoints, goToNextQuestion);
    } else {
      setCombo(currentTeamId, 0);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      play('wrong');
      showMiss('wrong');
    }
  };

  const format = QUESTION_TYPES[qCurrent?.type];

  // Desistir pede confirmação, e o cronômetro pausa enquanto a pessoa decide.
  const requestQuit = () => {
    if (answered || modalVisible) return;
    stop('tick');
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
        combo={feedbackCombo}
        comboBonus={feedbackCombo >= COMBO_BONUS_FROM ? COMBO_BONUS : 0}
        answer={revealedAnswer}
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

          {currentCombo >= 2 && (
            <View accessible accessibilityLabel={`${currentCombo} acertos seguidos`} style={styles.comboBadge}>
              <MaterialCommunityIcons name="lightning-bolt" size={12} color="#1a1200" />
              <Text style={styles.comboTxt}>{currentCombo} SEGUIDAS</Text>
            </View>
          )}

          {isLast && (
            <View style={styles.lastBadge}>
              <FontAwesome5 name="star" size={10} color="#ffd700" />
              <Text style={styles.lastTxt}> DOBRADOS!</Text>
            </View>
          )}
        </View>

        {format && (
          <View style={styles.formatRow}>
            <MaterialCommunityIcons name={format.icon} size={14} color={c.gold} />
            <Text style={styles.formatTxt}>{format.label}</Text>
          </View>
        )}

        {/* Pergunta */}
        {qCurrent.type === 'quote' && (
          <View style={styles.quoteBox}>
            <Text style={styles.quoteMark}>“</Text>
            <Text style={styles.quoteTxt}>{qCurrent.quote}</Text>
          </View>
        )}
        {qCurrent.type === 'complete' ? (
          <Text style={styles.verse} accessibilityLabel={qCurrent.verse.replace(BLANK, 'lacuna')}>
            {qCurrent.verse.split(BLANK).map((part, i) => (
              <Text key={i}>
                {i > 0 && <Text style={styles.blank}>{'\u00a0'.repeat(10)}</Text>}
                {part}
              </Text>
            ))}
          </Text>
        ) : qCurrent.type !== 'quote' && qCurrent.type !== 'tf' && (
          <Text style={styles.question}>{qCurrent.question}</Text>
        )}
        {qCurrent.type === 'complete' && qCurrent.ref && <Text style={styles.verseRef}>{qCurrent.ref}</Text>}
        {qCurrent.type === 'tf' && <Text style={styles.statement}>{qCurrent.question}</Text>}
        {qCurrent.type === 'quote' && <Text style={styles.quoteAsk}>{qCurrent.question}</Text>}
        {qCurrent.type === 'order' && (
          <Text style={styles.orderHint}>Toque na ordem certa · toque de novo para desfazer</Text>
        )}

        {/* Opções */}
        {qCurrent.type === 'tf' ? (
          <View style={styles.tfRow}>
            {qCurrent.options.map((o, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.tfBtn, answered && i === selectedOption && styles.optSelected, answered && styles.optDone]}
                accessibilityRole="button" accessibilityLabel={o} accessibilityState={{ disabled: answered || modalVisible }}
                onPress={() => answer(i)}
                disabled={answered || modalVisible}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name={i === 0 ? 'check-bold' : 'close-thick'} size={30} color={i === 0 ? c.mint : c.danger} />
                <Text style={[styles.tfTxt, answered && styles.optTxtDone]}>{o}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : qCurrent.type === 'order' ? (
          <View style={styles.optionsGrid}>
            {qCurrent.options.map((o, i) => {
              const position = picks.indexOf(i);
              const picked = position >= 0;
              return (
                <TouchableOpacity
                  key={i}
                  style={[styles.opt, picked && styles.optPicked, answered && styles.optDone]}
                  accessibilityRole="button"
                  accessibilityLabel={picked ? `${position + 1}º: ${o}` : o}
                  accessibilityState={{ disabled: answered || modalVisible, selected: picked }}
                  onPress={() => pickInOrder(i)}
                  disabled={answered || modalVisible}
                  activeOpacity={0.8}
                >
                  <View style={[styles.optLetter, picked && styles.optLetterPicked]}>
                    <Text style={[styles.optLetterTxt, picked && styles.optLetterPickedTxt]}>{picked ? position + 1 : '·'}</Text>
                  </View>
                  <Text style={[styles.optTxt, answered && styles.optTxtDone]}>{o}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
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
        )}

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
  comboBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: c.gold, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  comboTxt: { color: '#1a1200', fontSize: 10, fontWeight: '900', letterSpacing: 1 },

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

  // Formatos novos
  formatRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  formatTxt: { color: c.gold, fontSize: 12, fontWeight: '900', letterSpacing: 1.2 },
  statement: { fontSize: 21, color: '#fff', fontWeight: '700', lineHeight: 31, marginTop: 10, marginBottom: 24 },
  quoteBox: {
    marginTop: 12,
    marginBottom: 12,
    padding: 16,
    paddingTop: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(242,201,76,0.08)',
    borderLeftWidth: 3,
    borderLeftColor: c.gold,
  },
  quoteMark: { color: c.gold, fontSize: 36, fontWeight: '900', lineHeight: 36, height: 26 },
  quoteTxt: { color: '#fff', fontSize: 18, lineHeight: 27, fontStyle: 'italic', fontWeight: '600' },
  quoteAsk: { color: c.muted, fontSize: 15, fontWeight: '700', marginBottom: 16 },
  verse: { fontSize: 19, color: '#fff', fontWeight: '600', lineHeight: 31, marginTop: 10, marginBottom: 20 },
  verseRef: { color: c.gold, fontSize: 13, fontWeight: '800', marginTop: -12, marginBottom: 18 },
  blank: { textDecorationLine: 'underline', textDecorationColor: c.gold, color: c.gold },
  orderHint: { color: c.muted, fontSize: 13, marginTop: -10, marginBottom: 14 },
  tfRow: { flexDirection: 'row', gap: 12 },
  tfBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 26,
    borderRadius: 18,
    backgroundColor: c.elevated,
    borderWidth: 1,
    borderColor: '#36506C',
  },
  tfTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
  optPicked: { borderColor: c.gold, backgroundColor: 'rgba(242,201,76,0.10)' },
  optLetterPicked: { backgroundColor: c.gold },
  optLetterPickedTxt: { color: '#1a1200' },
});
