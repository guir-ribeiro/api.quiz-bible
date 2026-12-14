import { colors as c, page } from '../constants/theme';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import AdBanner from '../components/AdBanner';
import { questions } from './questions';
import { loadSeenIds, pickMixed } from '../constants/freshQuestions';
import { arrangeQuestions, createSeed } from '../constants/challenge';
import { ALL_TOPICS, TOPICS, filterQuestions } from '../constants/topics';

const MIN_TEAMS = 2;
const MAX_TEAMS = 8;
const QUESTION_PRESETS = [5, 10, 20];

const DIFFICULTY_CONFIG = {
  easy:   { label: 'Fácil',   icon: 'shield',       color: c.mint, pts: '10 pts' },
  medium: { label: 'Médio',   icon: 'shield-half',  color: '#ff9800', pts: '20 pts' },
  hard:   { label: 'Difícil', icon: 'shield-cross', color: c.danger, pts: '30 pts' },
};

export default function Setup() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { mode: requestedMode } = useLocalSearchParams();
  const initialMode = requestedMode === 'duo' ? 'duo' : 'solo';
  const [mode, setMode] = useState(initialMode); // 'solo' | 'duo'
  const [teamCountInput, setTeamCountInput] = useState(initialMode === 'duo' ? '2' : '1');
  const [teamNames, setTeamNames] = useState(initialMode === 'duo' ? ['', ''] : ['']);
  const [level, setLevel] = useState('easy');
  const [topic, setTopic] = useState(ALL_TOPICS);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const selectedTopic = TOPICS.find((t) => t.key === topic);
  const [questionCount, setQuestionCount] = useState('10');
  const pool = useMemo(() => filterQuestions(questions, { topic, difficulty: level }), [topic, level]);
  const requestedCount = Number(questionCount);
  // Temas pequenos podem não ter perguntas para uma partida longa.
  const shortOfQuestions = Number.isInteger(requestedCount) && requestedCount > pool.length;

  const setTeamName = (index, value) => {
    setTeamNames((names) => names.map((name, i) => (i === index ? value : name)));
  };

  const selectMode = (nextMode) => {
    const teamCount = nextMode === 'solo' ? 1 : MIN_TEAMS;
    setMode(nextMode);
    setTeamCountInput(String(teamCount));
    setTeamNames(Array(teamCount).fill(''));
  };

  const start = async () => {
    const count = Number(questionCount);
    if (!Number.isInteger(count) || count <= 0) {
      Alert.alert('Erro', 'Digite um número válido de perguntas');
      return;
    }
    if (pool.length === 0) {
      Alert.alert('Sem perguntas', 'Este tema ainda não tem perguntas neste nível. Escolha outro nível.');
      return;
    }
    // A semente embaralha as alternativas e vai junto no link do desafio,
    // para o amigo receber as mesmas perguntas na mesma ordem.
    const seed = createSeed();
    // Perguntas inéditas primeiro: lido na hora, porque a tela de
    // configuração continua montada entre uma partida e outra.
    const selected = arrangeQuestions(pickMixed(pool, count, await loadSeenIds()), seed);
    const teams = teamNames.map((name, idx) => ({
      id: idx,
      name: name.trim() || (mode === 'solo' ? 'Você' : `Time ${idx + 1}`),
      score: 0,
    }));
    router.push({
      pathname: '/game',
      params: { teams: JSON.stringify(teams), questions: JSON.stringify(selected), seed: String(seed) },
    });
  };

  return (
    <KeyboardAvoidingView style={[styles.wrapper, { paddingBottom: insets.bottom }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets={false}>

        {/* Header */}
        <View style={styles.headerSection}>
          <MaterialCommunityIcons name="sword-cross" size={40} color="#ffd700" />
          <Text style={styles.title}>Prepare seu duelo</Text>
          <Text style={styles.subtitle}>Escolha como você quer jogar hoje.</Text>

        </View>

        {/* Modo de Jogo — solo primeiro: é o caminho mais comum
            (a pessoa costuma abrir o app sozinha) e o de menor atrito. */}
        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[styles.modeChip, mode === 'solo' && styles.modeChipActive]}
            onPress={() => selectMode('solo')} accessibilityRole="radio" accessibilityState={{ checked: mode === 'solo', selected: mode === 'solo' }}
          >
            <FontAwesome5 name="user" size={16} color={mode === 'solo' ? c.background : c.muted} />
            <Text style={[styles.modeChipTxt, mode === 'solo' && styles.modeChipTxtActive]}>Solo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeChip, mode === 'duo' && styles.modeChipActive]}
            onPress={() => selectMode('duo')} accessibilityRole="radio" accessibilityState={{ checked: mode === 'duo', selected: mode === 'duo' }}
          >
            <FontAwesome5 name="users" size={16} color={mode === 'duo' ? c.background : c.muted} />
            <Text style={[styles.modeChipTxt, mode === 'duo' && styles.modeChipTxtActive]}>Em grupo</Text>
          </TouchableOpacity>
        </View>

        {/* Card: Times / Jogador */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <FontAwesome5 name={mode === 'solo' ? 'user' : 'users'} size={16} color="#ffd700" />
            <Text style={styles.cardTitle}>{mode === 'solo' ? 'JOGADOR' : 'TIMES'}</Text>
          </View>

          <Text style={styles.presetsLabel}>Quantidade de perguntas</Text>
          <View style={styles.presets}>
            {QUESTION_PRESETS.map((count) => (
              <TouchableOpacity
                key={count}
                accessibilityRole="radio"
                accessibilityLabel={`${count} perguntas`}
                accessibilityState={{ checked: questionCount === String(count), selected: questionCount === String(count) }}
                onPress={() => setQuestionCount(String(count))}
                style={[styles.preset, questionCount === String(count) && styles.presetActive]}
              >
                <Text style={styles.presetText}>{count}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.rowTwo}>
            {mode === 'duo' && (
              <View style={styles.half}>
                <Text style={styles.label}>Times ({MIN_TEAMS} a {MAX_TEAMS})</Text>
                <TextInput
                  style={styles.input}
                  accessibilityLabel={`Número de times, entre ${MIN_TEAMS} e ${MAX_TEAMS}`}
                  onBlur={() => setTeamCountInput(String(teamNames.length))}
                  maxLength={2}
                  value={teamCountInput}
                  keyboardType="numeric"
                  onChangeText={(text) => {
                    const digits = text.replace(/[^0-9]/g, '');
                    const count = Math.min(MAX_TEAMS, Math.max(MIN_TEAMS, Number(digits) || MIN_TEAMS));
                    setTeamCountInput(Number(digits) > MAX_TEAMS ? String(MAX_TEAMS) : digits);
                    setTeamNames((names) => Array.from({ length: count }, (_, i) => names[i] || ''));
                  }}
                  placeholderTextColor={c.muted}
                />
              </View>
            )}
            <View style={mode === 'duo' ? styles.half : { flex: 1 }}>
              <Text style={styles.label}>Perguntas</Text>
              <TextInput
                style={styles.input}
                accessibilityLabel="Número de perguntas"
                maxLength={3}
                value={questionCount}
                keyboardType="numeric"
                onChangeText={(text) => setQuestionCount(text.replace(/[^0-9]/g, ''))}
                placeholderTextColor={c.muted}
              />
            </View>
          </View>


          {teamNames.map((_, i) => (
            <View key={i} style={styles.teamInputWrapper}>
              <View style={styles.teamBadge}>
                <Text style={styles.teamBadgeTxt}>{i + 1}</Text>
              </View>
              <TextInput
                style={styles.teamInput}
                placeholder={mode === 'solo' ? 'Seu nome (opcional)' : `Nome do Time ${i + 1}`}
                accessibilityLabel={mode === 'solo' ? 'Seu nome' : `Nome do time ${i + 1}`}
                maxLength={32}
                value={teamNames[i]}
                onChangeText={(t) => setTeamName(i, t)}
                placeholderTextColor={c.muted}
              />
              <FontAwesome5 name="shield-alt" size={16} color="rgba(245,199,107,0.3)" />
            </View>
          ))}
        </View>

        {/* Tema: fechado numa linha; a lista só abre para quem quer filtrar. */}
        <View style={[styles.topicBox, topicsOpen && styles.topicBoxOpen]}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ expanded: topicsOpen }}
            accessibilityLabel={`Tema: ${selectedTopic.label}. ${topicsOpen ? 'Fechar lista de temas' : 'Filtrar por tema'}`}
            onPress={() => setTopicsOpen((open) => !open)}
            style={styles.topicRow}
          >
            <MaterialCommunityIcons name={selectedTopic.icon} size={18} color={topic === ALL_TOPICS ? c.muted : c.gold} />
            <Text style={styles.topicRowLabel} numberOfLines={1}>
              Tema: <Text style={[styles.topicRowValue, topic !== ALL_TOPICS && { color: c.gold }]}>{selectedTopic.label}</Text>
            </Text>
            <Text style={styles.topicRowAction}>{topicsOpen ? 'Fechar' : 'Filtrar'}</Text>
            <MaterialCommunityIcons name={topicsOpen ? 'chevron-up' : 'chevron-down'} size={20} color={c.muted} />
          </TouchableOpacity>

          {topicsOpen && (
            <View style={styles.topicGrid}>
              {TOPICS.map((t) => {
                const active = topic === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active, selected: active }}
                    accessibilityLabel={t.label}
                    onPress={() => { setTopic(t.key); setTopicsOpen(false); }}
                    style={[styles.topicChip, active && styles.topicChipActive]}
                  >
                    <MaterialCommunityIcons name={t.icon} size={18} color={active ? c.gold : c.muted} />
                    <Text style={[styles.topicTxt, active && styles.topicTxtActive]} numberOfLines={2}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Card: Dificuldade */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <FontAwesome5 name="fist-raised" size={16} color="#ffd700" />
            <Text style={styles.cardTitle}>DIFICULDADE</Text>
          </View>

          <View style={styles.diffRow}>
            {Object.entries(DIFFICULTY_CONFIG).map(([k, cfg]) => (
              <TouchableOpacity
                key={k}
                style={[
                  styles.diffChip,
                  level === k && { borderColor: cfg.color, backgroundColor: cfg.color + '22' },
                ]}
                onPress={() => setLevel(k)} accessibilityRole="radio" accessibilityState={{ checked: level === k, selected: level === k }} accessibilityLabel={`${cfg.label}, ${cfg.pts} por acerto`}
              >
                <MaterialCommunityIcons
                  name={cfg.icon}
                  size={28}
                  color={level === k ? cfg.color : c.muted}
                />
                <Text style={[styles.diffLabel, level === k && { color: cfg.color }]}>
                  {cfg.label}
                </Text>
                <Text style={[styles.diffPts, level === k && { color: cfg.color, opacity: 1 }]}>
                  {cfg.pts}
                </Text>
                {level === k && (
                  <View style={[styles.diffActiveDot, { backgroundColor: cfg.color }]} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Botão Iniciar */}
        {shortOfQuestions && (
          <Text style={styles.shortHint}>
            {pool.length === 0
              ? 'Este tema ainda não tem perguntas neste nível.'
              : `Este tema tem ${pool.length} ${pool.length === 1 ? 'pergunta' : 'perguntas'} neste nível — a partida vai usar todas.`}
          </Text>
        )}
        <Text style={styles.ruleHint}>20 segundos por pergunta · A última vale o dobro</Text>
        <TouchableOpacity accessibilityRole="button" style={styles.startBtn} onPress={start} activeOpacity={0.85}>
          <MaterialCommunityIcons name="sword-cross" size={26} color="#001a33" style={{ marginRight: 12 }} />
          <Text style={styles.startTxt}>Começar duelo</Text>
        </TouchableOpacity>

      </ScrollView>

      <AdBanner />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: c.background,
  },
  container: {
    ...page,
    padding: 20,
    paddingBottom: 20,
  },
  headerSection: {
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 8,
  },
  title: {
    fontSize: 30,
    color: c.gold,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.6,
    marginTop: 10,
    lineHeight: 38,
    textShadowColor: 'rgba(245,199,107,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 0,
  },
  subtitle: {
    color: c.muted,
    fontSize: 13,
    letterSpacing: 1,
    marginTop: 6,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  modeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  modeChipActive: {
    backgroundColor: c.gold,
    borderColor: c.gold,
  },
  modeChipTxt: {
    color: c.muted,
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 1,
  },
  modeChipTxtActive: { color: c.background },
  card: {
    backgroundColor: c.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2B3C55',
    padding: 20,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  cardTitle: {
    color: c.gold,
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 0.7,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  half: { flex: 1 },
  label: {
    fontSize: 11,
    color: c.gold,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#36506C',
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  teamInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2B3C55',
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  teamBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  teamBadgeTxt: {
    color: c.background,
    fontWeight: '900',
    fontSize: 13,
  },
  teamInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: '#fff',
  },
  diffRow: {
    flexDirection: 'row',
    gap: 10,
  },
  diffChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    position: 'relative',
  },
  diffLabel: {
    color: c.muted,
    fontWeight: '900',
    fontSize: 12,
    textTransform: 'uppercase',
    marginTop: 6,
    letterSpacing: 1,
  },
  diffPts: {
    color: c.muted,
    fontSize: 10,
    marginTop: 2,
    opacity: 1,
  },
  diffActiveDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 10,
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
  },
  startTxt: {
    color: c.background,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  presetsLabel: { color: c.muted, fontSize: 13, textAlign: 'center', marginBottom: 10 },
  presets: { flexDirection: 'row', justifyContent: 'center', gap: 8, width: '100%', maxWidth: 360, alignSelf: 'center', marginBottom: 18 },
  preset: { flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 4, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: c.border },
  presetActive: { borderColor: c.gold, backgroundColor: '#302D28' },
  presetText: { color: c.text, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  topicBox: { backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: '#2B3C55', paddingHorizontal: 16, marginBottom: 16 },
  topicBoxOpen: { paddingBottom: 16 },
  topicRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10 },
  topicRowLabel: { flex: 1, color: c.muted, fontSize: 15 },
  topicRowValue: { color: c.text, fontWeight: '800' },
  topicRowAction: { color: c.muted, fontSize: 13, fontWeight: '700' },
  topicGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  topicChip: { flexBasis: '48%', flexGrow: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: 'rgba(255,255,255,0.03)' },
  topicChipActive: { borderColor: c.gold, backgroundColor: '#302D28' },
  topicTxt: { flexShrink: 1, color: c.muted, fontSize: 14, fontWeight: '700' },
  topicTxtActive: { color: c.text },
  shortHint: { color: '#ff9800', fontSize: 13, textAlign: 'center', marginTop: 4 },
  ruleHint: { color: c.muted, fontSize: 12, textAlign: 'center', marginVertical: 12 },
  bannerContainer: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
});
