import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { isExpoGo } from '../constants/env';
import StreakBadge from '../components/StreakBadge';
import { questions } from './questions';

// No Expo Go o módulo nativo de ads não existe — evita importar a lib nesse caso.
let BannerAd, BannerAdSize, TestIds;
if (!isExpoGo) {
  ({ BannerAd, BannerAdSize, TestIds } = require('react-native-google-mobile-ads'));
}

const BANNER_ID = isExpoGo
  ? null
  : __DEV__
  ? TestIds.BANNER
  // Bloco "Duelo biblico - faixa" (formato Banner no AdMob).
  : 'ca-app-pub-6614144876074379/1172852187';

const DIFFICULTY_CONFIG = {
  easy:   { label: 'Fácil',   icon: 'shield',       color: '#4caf50', pts: '10 pts' },
  medium: { label: 'Médio',   icon: 'shield-half',  color: '#ff9800', pts: '20 pts' },
  hard:   { label: 'Difícil', icon: 'shield-cross', color: '#f44336', pts: '30 pts' },
};

export default function Setup() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState('solo'); // 'solo' | 'duo'
  const [teamCountInput, setTeamCountInput] = useState('1');
  const [teamNames, setTeamNames] = useState(['']);
  const [level, setLevel] = useState('easy');
  const [questionCount, setQuestionCount] = useState('10');

  const setTeamName = (i, v) => {
    const t = [...teamNames];
    t[i] = v;
    setTeamNames(t);
  };

  const selectMode = (m) => {
    setMode(m);
    if (m === 'solo') {
      setTeamCountInput('1');
      setTeamNames(['']);
    } else {
      setTeamCountInput('2');
      setTeamNames(['', '']);
    }
  };

  const start = () => {
    const filtered = questions.filter((q) => q.difficulty === level);
    const count = parseInt(questionCount);
    if (!count || count <= 0) {
      Alert.alert('Erro', 'Digite um número válido de perguntas');
      return;
    }
    const shuffled = [...filtered];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const selected = shuffled.slice(0, Math.min(count, shuffled.length));
    const teams = teamNames.map((name, idx) => ({
      id: idx,
      name: name || (mode === 'solo' ? 'Você' : `Time ${idx + 1}`),
      score: 0,
    }));
    router.push({
      pathname: '/game',
      params: { teams: JSON.stringify(teams), questions: JSON.stringify(selected) },
    });
  };

  return (
    <View style={[styles.wrapper, { paddingBottom: insets.bottom }]}>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.headerSection}>
          <MaterialCommunityIcons name="sword-cross" size={40} color="#ffd700" />
          <Text style={styles.title}>Configurar{'\n'}Batalha</Text>
          <Text style={styles.subtitle}>Escolha suas regras de combate</Text>
          <StreakBadge style={{ marginTop: 12 }} />
        </View>

        {/* Modo de Jogo — solo primeiro: é o caminho mais comum
            (a pessoa costuma abrir o app sozinha) e o de menor atrito. */}
        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[styles.modeChip, mode === 'solo' && styles.modeChipActive]}
            onPress={() => selectMode('solo')}
          >
            <FontAwesome5 name="user" size={16} color={mode === 'solo' ? '#001a33' : 'rgba(255,255,255,0.5)'} />
            <Text style={[styles.modeChipTxt, mode === 'solo' && styles.modeChipTxtActive]}>MODO SOLO</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeChip, mode === 'duo' && styles.modeChipActive]}
            onPress={() => selectMode('duo')}
          >
            <FontAwesome5 name="users" size={16} color={mode === 'duo' ? '#001a33' : 'rgba(255,255,255,0.5)'} />
            <Text style={[styles.modeChipTxt, mode === 'duo' && styles.modeChipTxtActive]}>DUELO EM GRUPO</Text>
          </TouchableOpacity>
        </View>

        {/* Card: Times / Jogador */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <FontAwesome5 name={mode === 'solo' ? 'user' : 'users'} size={16} color="#ffd700" />
            <Text style={styles.cardTitle}>{mode === 'solo' ? 'JOGADOR' : 'TIMES'}</Text>
          </View>

          <View style={styles.rowTwo}>
            {mode === 'duo' && (
              <View style={styles.half}>
                <Text style={styles.label}>Nº de Times</Text>
                <TextInput
                  style={styles.input}
                  value={teamCountInput}
                  keyboardType="numeric"
                  onChangeText={(text) => {
                    const only = text.replace(/[^0-9]/g, '');
                    setTeamCountInput(only);
                    const count = Math.max(2, parseInt(only || 2));
                    setTeamNames(Array(count).fill(''));
                  }}
                  placeholderTextColor="#555"
                />
              </View>
            )}
            <View style={mode === 'duo' ? styles.half : { flex: 1 }}>
              <Text style={styles.label}>Nº de Perguntas</Text>
              <TextInput
                style={styles.input}
                value={questionCount}
                keyboardType="numeric"
                onChangeText={(text) => setQuestionCount(text.replace(/[^0-9]/g, ''))}
                placeholderTextColor="#555"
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
                value={teamNames[i]}
                onChangeText={(t) => setTeamName(i, t)}
                placeholderTextColor="#555"
              />
              <FontAwesome5 name="shield-alt" size={16} color="rgba(255,215,0,0.3)" />
            </View>
          ))}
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
                onPress={() => setLevel(k)}
              >
                <MaterialCommunityIcons
                  name={cfg.icon}
                  size={28}
                  color={level === k ? cfg.color : 'rgba(255,255,255,0.3)'}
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
        <TouchableOpacity style={styles.startBtn} onPress={start} activeOpacity={0.85}>
          <MaterialCommunityIcons name="sword-cross" size={26} color="#001a33" style={{ marginRight: 12 }} />
          <Text style={styles.startTxt}>INICIAR BATALHA</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* Banner (desligado no Expo Go, onde o módulo nativo não existe) */}
      {!isExpoGo && (
        <View style={styles.bannerContainer}>
          <BannerAd
            unitId={BANNER_ID}
            size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
            requestOptions={{ requestNonPersonalizedAdsOnly: true }}
          />
        </View>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#001a33',
  },
  container: {
    padding: 20,
    paddingBottom: 20,
  },
  headerSection: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 8,
  },
  title: {
    fontSize: 36,
    color: '#ffd700',
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 3,
    marginTop: 10,
    lineHeight: 42,
    textShadowColor: 'rgba(255,215,0,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.5)',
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
    backgroundColor: '#ffd700',
    borderColor: '#ffd700',
  },
  modeChipTxt: {
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 1,
  },
  modeChipTxtActive: { color: '#001a33' },
  card: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.15)',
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
    color: '#ffd700',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 3,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  half: { flex: 1 },
  label: {
    fontSize: 11,
    color: 'rgba(255,215,0,0.7)',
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
    borderColor: 'rgba(255,215,0,0.2)',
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
    borderColor: 'rgba(255,215,0,0.15)',
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  teamBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ffd700',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  teamBadgeTxt: {
    color: '#001a33',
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
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '900',
    fontSize: 12,
    textTransform: 'uppercase',
    marginTop: 6,
    letterSpacing: 1,
  },
  diffPts: {
    color: 'rgba(255,255,255,0.2)',
    fontSize: 10,
    marginTop: 2,
    opacity: 0.7,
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
  },
  startTxt: {
    color: '#001a33',
    fontSize: 20,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 3,
  },
  bannerContainer: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
});
