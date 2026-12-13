import { useReducedMotion } from '../hooks/useReducedMotion';
import { colors as c, page } from '../constants/theme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Modal, Animated, Easing, ScrollView
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useInterstitialAd } from '../hooks/useInterstitialAd';
import { useSounds } from '../hooks/useSounds';

const TIME = 20;
const points = { easy: 10, medium: 20, hard: 30 };
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const DIFF_COLORS = { easy: c.mint, medium: '#ff9800', hard: c.danger };
const FEEDBACK_BG = { correct: '#1a4a1a', wrong: '#4a1a1a', timeout: '#4a2e00', skip: '#2a2a2a' };
const FEEDBACK_BORDER = { correct: c.mint, wrong: c.danger, timeout: '#ff9800', skip: '#888' };

// Multiplicador por nº de tentativas: 100% → 75% → 50%
const STEAL_MULTIPLIERS = [1, 0.75, 0.5];

// ── Feedback Modal ───────────────────────────────────────────────
const FeedbackModal = ({ visible, type, pts, teamName, isSolo }) => {
  const reducedMotion = useReducedMotion();
  const anim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (reducedMotion) { anim.setValue(1); scaleAnim.setValue(1); return; }
    if (visible) {
      Animated.parallel([
        Animated.spring(anim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }),
      ]).start();
    } else {
      anim.setValue(0);
      scaleAnim.setValue(0.5);
    }
    return () => { anim.stopAnimation(); scaleAnim.stopAnimation(); };
  }, [visible, reducedMotion, anim, scaleAnim]);

  if (!visible) return null;

  const configs = {
    correct: {
      icon: <Ionicons name="checkmark-circle" size={90} color="#4caf50" />,
      title: 'CORRETO!',
      message: `+${pts} pontos para\n${teamName}`,
    },
    wrong: {
      icon: <Ionicons name="close-circle" size={90} color="#f44336" />,
      title: 'QUASE LÁ!',
      message: isSolo ? 'Cada pergunta é uma chance de aprender.' : 'O próximo time pode roubar a vez…',
    },
    timeout: {
      icon: <MaterialCommunityIcons name="timer-off" size={90} color="#ff9800" />,
      title: 'TEMPO ESGOTADO!',
      message: isSolo ? 'Respire. A próxima é uma nova chance.' : 'Passando para o próximo time…',
    },
    skip: {
      icon: <MaterialCommunityIcons name="skip-next-circle" size={90} color="#888" />,
      title: 'VAMOS APRENDER',
      message: 'Esta pergunta estará na revisão ao final.',
    },
  };

  const cfg = configs[type] || configs.correct;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [400, 0] });

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={modal.overlay}>
        <Animated.View style={[
          modal.content,
          {
            backgroundColor: FEEDBACK_BG[type],
            borderColor: FEEDBACK_BORDER[type],
            transform: [{ translateY }, { scale: scaleAnim }],
          },
        ]}>
          {cfg.icon}
          <Text style={modal.title}>{cfg.title}</Text>
          <Text style={modal.message}>{cfg.message}</Text>
        </Animated.View>
      </View>
    </Modal>
  );
};

const QuitModal = ({ visible, onContinue, onQuit }) => {
  if (!visible) return null;
  return (
    <View style={quitModal.overlay} accessibilityViewIsModal>
      <View style={quitModal.content}>
        <View style={quitModal.iconWrap}>
          <Ionicons name="exit-outline" size={28} color={c.gold} />
        </View>
        <Text style={quitModal.title}>Sair da partida?</Text>
        <Text style={quitModal.message}>Seu progresso desta partida será perdido.</Text>
        <TouchableOpacity accessibilityRole="button" onPress={onQuit} style={quitModal.quitButton}>
          <Text style={quitModal.quitText}>Sair da partida</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={onContinue} style={quitModal.continueButton}>
          <Text style={quitModal.continueText}>Continuar jogando</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const quitModal = StyleSheet.create({
  overlay: { position: 'absolute', zIndex: 20, elevation: 20, top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(3, 9, 18, 0.78)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { width: '100%', maxWidth: 360, padding: 24, borderRadius: 24, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center' },
  iconWrap: { width: 56, height: 56, borderRadius: 18, backgroundColor: '#302B25', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { color: c.text, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  message: { color: c.muted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, marginBottom: 22 },
  quitButton: { width: '100%', minHeight: 48, borderRadius: 14, backgroundColor: c.danger, alignItems: 'center', justifyContent: 'center' },
  quitText: { color: c.background, fontSize: 15, fontWeight: '800' },
  continueButton: { width: '100%', minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  continueText: { color: c.muted, fontSize: 15, fontWeight: '700' },
});

const modal = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '88%',
    borderRadius: 28,
    padding: 40,
    alignItems: 'center',
    borderWidth: 2,
  },
  title: {
    fontSize: 28,
    color: '#fff',
    fontWeight: '900',
    marginTop: 16,
    letterSpacing: 0,
    textAlign: 'center',
  },
  message: {
    fontSize: 17,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 24,
  },
});

// ── Timer ────────────────────────────────────────────────────────
const TimerDisplay = ({ time, play }) => {
  const reducedMotion = useReducedMotion();
  const color = time > 10 ? c.gold : time > 5 ? '#ff9800' : c.danger;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (time <= 5 && time > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      play?.('tick');
      if (reducedMotion) return;
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.2, duration: 100, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      ]).start();
    }
    return () => scaleAnim.stopAnimation();
  }, [time, play, scaleAnim, reducedMotion]);

  return (
    <Animated.View style={[timerSt.circle, { borderColor: color, transform: [{ scale: scaleAnim }] }]}>
      <Text style={[timerSt.number, { color }]}>{time}</Text>
      <Text style={timerSt.label}>SEG</Text>
    </Animated.View>
  );
};

const timerSt = StyleSheet.create({
  circle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  number: { fontSize: 30, fontWeight: '900', lineHeight: 34 },
  label: { fontSize: 9, color: '#aaa', letterSpacing: 1 },
});

// ── Game Screen ──────────────────────────────────────────────────
export default function Game() {
  useInterstitialAd();
  const { play } = useSounds();

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { teams: t, questions: q, daily, day } = useLocalSearchParams();

  const initialTeams = t ? JSON.parse(t).sort(() => 0.5 - Math.random()) : [];
  const qs = q ? JSON.parse(q) : [];

  const [teams, setTeams] = useState(initialTeams);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [originalTeam, setOriginalTeam] = useState(0);   // quem começou a pergunta
  const [currentTeam, setCurrentTeam] = useState(0);     // quem responde agora
  const [stealCount, setStealCount] = useState(0);       // 0 = original, 1 = 1º roubo, 2 = 2º roubo
  const [time, setTime] = useState(TIME);
  const [answered, setAnswered] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [feedbackType, setFeedbackType] = useState(null);
  const [gainedPoints, setGainedPoints] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [quitting, setQuitting] = useState(false); // diálogo de saída aberto
  const missedQuestionsRef = useRef([]); // perguntas que ninguém acertou (pra revisão final)
  const resultsRef = useRef(''); // '1' acerto / '0' ninguém acertou, na ordem (grade do compartilhamento)

  const reducedMotion = useReducedMotion();
  const cardAnim = useRef(new Animated.Value(0)).current;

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
  const doubleMultiplier = isLast ? 2 : 1;
  const diffColor = DIFF_COLORS[qCurrent?.difficulty];

  // Pontos em disputa agora (100% → 75% → 50%, dobrados se for a última)
  const stealMultiplier = STEAL_MULTIPLIERS[stealCount] ?? 0.5;
  const currentPoints = Math.round(
    (points[qCurrent?.difficulty] || 0) * doubleMultiplier * stealMultiplier
  );


  const showFeedbackAndNext = (type, pts, nextAction) => {
    setFeedbackType(type);
    setGainedPoints(pts);
    setAnswered(true);
    setModalVisible(true);
    setTimeout(() => { setModalVisible(false); nextAction(); }, 2500);
  };

  const handleTimeout = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    // Buzzer aqui, não vaia: a vaia fica reservada para quando ninguém acerta
    // (senão tocaria duas vezes seguidas quando o tempo esgota e a pergunta é pulada).
    play('wrong');
    showFeedbackAndNext('timeout', 0, handleWrongOrTimeout);
  };

  const answer = (idx) => {
    if (answered || modalVisible) return;
    setSelectedOption(idx);
    const correct = idx === qCurrent.correct;

    if (correct) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      play('correct');
      resultsRef.current += '1';
      setTeams((prev) => {
        const n = [...prev];
        n[currentTeam].score += currentPoints;
        return n;
      });
      showFeedbackAndNext('correct', currentPoints, goToNextQuestion);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      play('wrong');
      showFeedbackAndNext('wrong', 0, handleWrongOrTimeout);
    }
  };

  // Erro OU timeout: passa pro próximo ou pula pergunta
  const handleWrongOrTimeout = () => {
    // Se só tem 1 time ou já foi o 2º roubo → pula pergunta
    if (teams.length < 2 || stealCount >= 2) {
      showSkipAndGoNext();
      return;
    }
    // Passa pro próximo time
    setStealCount((c) => c + 1);
    setCurrentTeam((c) => (c + 1) % teams.length);
    setTime(TIME);
    setAnswered(false);
    setSelectedOption(null);
  };

  // Mostra modal de "pulada" e avança
  const showSkipAndGoNext = () => {
    missedQuestionsRef.current = [...missedQuestionsRef.current, qCurrent];
    resultsRef.current += '0';
    play('boo'); // ninguém acertou — vaia coletiva, não dirigida a um jogador
    setFeedbackType('skip');
    setGainedPoints(0);
    setAnswered(true);
    setModalVisible(true);
    setTimeout(() => { setModalVisible(false); goToNextQuestion(); }, 2000);
  };

  const goToNextQuestion = () => {
    if (questionIndex + 1 >= qs.length) {
      router.replace({
        pathname: '/result',
        params: {
          teams: JSON.stringify(teams),
          missed: JSON.stringify(missedQuestionsRef.current),
          total: String(qs.length),
          ...(daily ? { daily: '1', day, results: resultsRef.current } : {}),
        },
      });
      return;
    }
    const nextOriginal = (originalTeam + 1) % teams.length;
    setQuestionIndex((i) => i + 1);
    setOriginalTeam(nextOriginal);
    setCurrentTeam(nextOriginal);
    setStealCount(0);
    setTime(TIME);
    setAnswered(false);
    setSelectedOption(null);
  };

  // Desistir: confirma antes, pra ninguém perder a partida por toque acidental.
  // O cronômetro fica pausado enquanto a pessoa decide.
  const confirmQuit = () => {
    if (answered || modalVisible) return;
    setQuitting(true);
  };

  const timeoutHandler = useRef(handleTimeout);
  useEffect(() => { timeoutHandler.current = handleTimeout; });
  useEffect(() => {
    if (!qs.length || !teams.length || answered || modalVisible || quitting) return;
    if (time === 0) { timeoutHandler.current(); return; }
    const timer = setTimeout(() => setTime((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [time, answered, modalVisible, quitting, qs.length, teams.length]);

  if (qs.length === 0 || teams.length === 0) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text style={{ color: '#fff' }}>Carregando...</Text>
      </View>
    );
  }

  const cardTranslateY = cardAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 }]}>

      <FeedbackModal
        visible={modalVisible}
        type={feedbackType}
        pts={gainedPoints}
        teamName={teams[currentTeam]?.name}
        isSolo={teams.length === 1}
      />

      <QuitModal
        visible={quitting}
        onContinue={() => setQuitting(false)}
        onQuit={() => { setQuitting(false); router.replace('/'); }}
      />

      <ScrollView contentContainerStyle={styles.gameContent} showsVerticalScrollIndicator={false}>
      {/* TOP BAR */}
      <View style={styles.topBar}>
        <TimerDisplay time={time} play={play} />

        <View style={styles.turnInfo}>
          <Text style={styles.turnLabel}>{teams.length > 1 ? 'VEZ DE' : 'JOGANDO COMO'}</Text>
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
            onPress={confirmQuit}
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

      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: qs.length, now: questionIndex + 1 }} style={styles.roundTrack}><View style={[styles.roundFill, { width: `${((questionIndex + 1) / qs.length) * 100}%` }]} /></View>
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
              {{ easy: 'Fácil', medium: 'Médio', hard: 'Difícil' }[qCurrent.difficulty]}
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
