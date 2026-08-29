import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, ScrollView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useEffect, useRef, useState, useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { getDailyQuestions, DAILY_QUESTION_COUNT } from '../constants/dailyChallenge';
import { useDailyVerseNotification } from '../hooks/useDailyVerseNotification';
import { loadProgress, getDisplayStreak, isDailyDone } from '../constants/progress';

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useDailyVerseNotification();

  const [progress, setProgress] = useState(null);
  const streak = progress ? getDisplayStreak(progress) : 0;
  const dailyDone = progress ? isDailyDone(progress) : false;

  // Recarrega sempre que a tela volta ao foco (ex: ao terminar uma partida)
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadProgress().then((p) => { if (alive) setProgress(p); });
      return () => { alive = false; };
    }, [])
  );

  const startDailyChallenge = () => {
    const teams = [{ id: 0, name: 'Você', score: 0 }];
    router.push({
      pathname: '/game',
      params: {
        teams: JSON.stringify(teams),
        questions: JSON.stringify(getDailyQuestions()),
        daily: '1',
      },
    });
  };

  const pulse = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.06, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });

  return (
    <View style={styles.container}>
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 64 },
      ]}
      showsVerticalScrollIndicator={false}
    >

      {/* Estrelas decorativas */}
      <View style={styles.starsRow}>
        {[...Array(5)].map((_, i) => (
          <FontAwesome5 key={i} name="star" size={10} color="#ffd700" style={{ opacity: 0.3 + i * 0.1, marginHorizontal: 8 }} />
        ))}
      </View>

      {/* Logo */}
      <View style={styles.logoContainer}>
        <View style={styles.glowRing} />
        <View style={styles.logoCircle}>
          <MaterialCommunityIcons name="sword-cross" size={90} color="#ffd700" />
          <FontAwesome5 name="bible" size={32} color="#fff" style={{ marginTop: -10 }} />
        </View>
      </View>

      {/* Título */}
      <Animated.View style={{ opacity: glowOpacity, alignItems: 'center' }}>
        <Text style={styles.titleDuelo}>DUELO</Text>
        <View style={styles.titleBanner}>
          <FontAwesome5 name="star" size={10} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.titleBiblico}>BÍBLICO</Text>
          <FontAwesome5 name="star" size={10} color="#fff" style={{ marginLeft: 8 }} />
        </View>
      </Animated.View>

      <Text style={styles.sub}>Desafie sua família com perguntas da Palavra!</Text>

      {/* Divisor */}
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <FontAwesome5 name="cross" size={12} color="#ffd700" style={{ marginHorizontal: 10 }} />
        <View style={styles.dividerLine} />
      </View>

      {/* Botão */}
      <Animated.View style={[styles.btnWrapper, { transform: [{ scale: pulse }] }]}>
        <TouchableOpacity style={styles.btn} onPress={() => router.push('/setup')} activeOpacity={0.85}>
          <MaterialCommunityIcons name="sword-cross" size={24} color="#001a33" style={{ marginRight: 10 }} />
          <Text style={styles.btnTxt}>INICIAR BATALHA</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Desafio do Dia — a sequência vive dentro dele, para deixar claro
          que é este botão (e não a batalha livre) que mantém o streak. */}
      <TouchableOpacity
        style={[styles.dailyBtn, dailyDone && styles.dailyBtnDone]}
        onPress={startDailyChallenge}
        activeOpacity={0.85}
      >
        <MaterialCommunityIcons
          name={dailyDone ? 'check-circle' : 'calendar-star'}
          size={22}
          color={dailyDone ? '#4caf50' : '#ffd700'}
          style={{ marginRight: 10 }}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.dailyBtnTxt, dailyDone && styles.dailyBtnTxtDone]}>
            {dailyDone ? 'DESAFIO CONCLUÍDO' : 'DESAFIO DO DIA'}
          </Text>
          <Text style={styles.dailyBtnSub}>
            {dailyDone
              ? 'Volte amanhã para o próximo'
              : `${DAILY_QUESTION_COUNT} perguntas • novas a cada dia`}
          </Text>
        </View>

        {progress && (
          <View style={styles.streakInline}>
            <MaterialCommunityIcons
              name="fire"
              size={15}
              color={streak > 0 ? '#ff9800' : 'rgba(255,152,0,0.4)'}
            />
            <Text style={[styles.streakInlineTxt, streak === 0 && styles.streakInlineTxtOff]}>
              {streak > 0 ? streak : '–'}
            </Text>
          </View>
        )}
      </TouchableOpacity>

    </ScrollView>

    {/* Rodapé fixo no rodapé da tela, fora do fluxo rolável */}
    <Text style={[styles.footerTxt, { bottom: insets.bottom + 18 }]}>
      ✝ Que a sabedoria seja sua espada ✝
    </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001a33',
  },
  scrollContent: {
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
    paddingHorizontal: 30,
  },
  starsRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    position: 'relative',
  },
  glowRing: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255, 215, 0, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.15)',
  },
  logoCircle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#00122a',
    borderWidth: 3,
    borderColor: '#ffd700',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 20,
    shadowColor: '#ffd700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
  },
  titleDuelo: {
    fontSize: 72,
    color: '#ffd700',
    fontWeight: '900',
    letterSpacing: 8,
    textShadowColor: 'rgba(255, 215, 0, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
    lineHeight: 78,
  },
  titleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a3a6a',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    marginTop: 4,
    marginBottom: 16,
  },
  titleBiblico: {
    fontSize: 28,
    color: '#fff',
    fontWeight: '900',
    letterSpacing: 6,
  },
  sub: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    letterSpacing: 0.5,
    lineHeight: 22,
    marginBottom: 20,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '80%',
    marginBottom: 30,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
  },
  btnWrapper: {
    width: '100%',
    marginBottom: 30,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffd700',
    paddingVertical: 20,
    borderRadius: 14,
    borderBottomWidth: 5,
    borderBottomColor: '#b8860b',
    elevation: 12,
    shadowColor: '#ffd700',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  btnTxt: {
    color: '#001a33',
    fontSize: 22,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 3,
  },
  streakInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,152,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,152,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    marginLeft: 10,
  },
  streakInlineTxt: {
    color: '#ff9800',
    fontWeight: '900',
    fontSize: 14,
  },
  streakInlineTxtOff: {
    color: 'rgba(255,152,0,0.45)',
  },
  dailyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    backgroundColor: 'rgba(255,215,0,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.35)',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 14,
    marginBottom: 26,
  },
  dailyBtnDone: {
    backgroundColor: 'rgba(76,175,80,0.08)',
    borderColor: 'rgba(76,175,80,0.35)',
  },
  dailyBtnTxt: {
    color: '#ffd700',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 2,
  },
  dailyBtnTxtDone: {
    color: '#4caf50',
  },
  dailyBtnSub: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 11,
    marginTop: 2,
  },
  footerTxt: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 12,
    letterSpacing: 1,
    fontStyle: 'italic',
    position: 'absolute',
    alignSelf: 'center',
  },
});
