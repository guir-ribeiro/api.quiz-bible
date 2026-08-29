import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Modal, Animated, Easing, Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useInterstitialAd } from '../hooks/useInterstitialAd';
import { useSounds } from '../hooks/useSounds';

const TIME = 20;
const points = { easy: 10, medium: 20, hard: 30 };
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const DIFF_COLORS = { easy: '#4caf50', medium: '#ff9800', hard: '#f44336' };
const FEEDBACK_BG = { correct: '#1a4a1a', wrong: '#4a1a1a', timeout: '#4a2e00', skip: '#2a2a2a' };
const FEEDBACK_BORDER = { correct: '#4caf50', wrong: '#f44336', timeout: '#ff9800', skip: '#888' };

// Multiplicador por nº de tentativas: 100% → 75% → 50%
const STEAL_MULTIPLIERS = [1, 0.75, 0.5];

// ── Feedback Modal ───────────────────────────────────────────────
const FeedbackModal = ({ visible, type, pts, teamName }) => {
  const anim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(anim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }),
      ]).start();
    } else {
      anim.setValue(0);
      scaleAnim.setValue(0.5);
    }
  }, [visible]);

  if (!visible) return null;

  const configs = {
    correct: {
      icon: <Ionicons name="checkmark-circle" size={90} color="#4caf50" />,
      title: 'CORRETO!',
      message: `+${pts} pontos para\n${teamName}`,
    },
    wrong: {
      icon: <Ionicons name="close-circle" size={90} color="#f44336" />,
      title: 'ERRADO!',
      message: 'O próximo time\npode roubar a vez...',
    },
    timeout: {
      icon: <MaterialCommunityIcons name="timer-off" size={90} color="#ff9800" />,
      title: 'TEMPO ESGOTADO!',
      message: 'Passando para\no próximo...',
    },
    skip: {
      icon: <MaterialCommunityIcons name="skip-next-circle" size={90} color="#888" />,
      title: 'PERGUNTA PULADA!',
      message: 'Ninguém acertou...\nPróxima!',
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
    fontSize: 38,
    color: '#fff',
    fontWeight: '900',
    marginTop: 16,
    letterSpacing: 2,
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
  const color = time > 10 ? '#ffd700' : time > 5 ? '#ff9800' : '#f44336';
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (time <= 5 && time > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      play?.('tick');
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.2, duration: 100, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      ]).start();
    }
  }, [time]);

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
  const { teams: t, questions: q, daily } = useLocalSearchParams();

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

  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    cardAnim.setValue(0);
    Animated.timing(cardAnim, {
      toValue: 1,
      duration: 350,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [questionIndex]);

  if (qs.length === 0 || teams.length === 0) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text style={{ color: '#fff' }}>Carregando...</Text>
      </View>
    );
  }

  const qCurrent = qs[questionIndex];
  const isLast = questionIndex === qs.length - 1;
  const doubleMultiplier = isLast ? 2 : 1;
  const diffColor = DIFF_COLORS[qCurrent.difficulty];

  // Pontos em disputa agora (100% → 75% → 50%, dobrados se for a última)
  const stealMultiplier = STEAL_MULTIPLIERS[stealCount] ?? 0.5;
  const currentPoints = Math.round(
    points[qCurrent.difficulty] * doubleMultiplier * stealMultiplier
  );

  useEffect(() => {
    if (answered || modalVisible || quitting) return;
    if (time === 0) { handleTimeout(); return; }
    const timer = setTimeout(() => setTime((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [time, answered, modalVisible, quitting]);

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
          ...(daily ? { daily: '1' } : {}),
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
    Alert.alert(
      'Desistir da partida?',
      'O progresso desta partida será perdido.',
      [
        { text: 'Continuar jogando', style: 'cancel', onPress: () => setQuitting(false) },
        { text: 'Desistir', style: 'destructive', onPress: () => router.replace('/') },
      ],
      { onDismiss: () => setQuitting(false) } // Android: toque fora do diálogo
    );
  };

  const cardTranslateY = cardAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 }]}>

      <FeedbackModal
        visible={modalVisible}
        type={feedbackType}
        pts={gainedPoints}
        teamName={teams[currentTeam]?.name}
      />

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
              {qCurrent.difficulty.toUpperCase()}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001a33',
    paddingHorizontal: 16,
  },

  rightCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  quitBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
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
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  turnName: {
    fontSize: 20,
    color: '#ffd700',
    fontWeight: '900',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  stealBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f44336',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 3,
  },
  stealTxt: { color: '#fff', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  progressBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'rgba(255,215,0,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.3)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  progressTxt: { color: '#ffd700', fontWeight: '900', fontSize: 20 },
  progressSep: { color: 'rgba(255,255,255,0.3)', fontSize: 14, marginHorizontal: 2 },
  progressTotal: { color: 'rgba(255,255,255,0.4)', fontSize: 13 },

  // PLACAR
  scoreRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  scoreItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  scoreItemActive: {
    backgroundColor: 'rgba(255,215,0,0.1)',
    borderColor: '#ffd700',
  },
  scoreName: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 4,
  },
  scoreNameActive: { color: '#ffd700' },
  scorePoints: {
    fontSize: 24,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '900',
  },
  scorePointsActive: { color: '#fff' },
  scorePts: { fontSize: 9, color: 'rgba(255,255,255,0.3)', letterSpacing: 1 },

  // CARD
  questionCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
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
    backgroundColor: 'rgba(255,215,0,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.3)',
  },
  pointsTxt: { color: '#ffd700', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  lastBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,215,0,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.4)',
  },
  lastTxt: { color: '#ffd700', fontSize: 10, fontWeight: '900', letterSpacing: 1 },

  question: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: 20,
    flex: 1,
    textAlignVertical: 'center',
  },

  // OPÇÕES
  optionsGrid: { gap: 10 },
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0a2a4a',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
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
    backgroundColor: '#ffd700',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    flexShrink: 0,
  },
  optLetterDone: { backgroundColor: '#444' },
  optLetterTxt: { color: '#001a33', fontWeight: '900', fontSize: 14 },
  optTxt: { flex: 1, fontSize: 15, color: '#fff', fontWeight: '700' },
  optTxtDone: { color: 'rgba(255,255,255,0.4)' },
});
