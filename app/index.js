import { View, Text, Pressable, StyleSheet, ScrollView, AppState } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useState, useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getDailyQuestions, getDayKey, DAILY_QUESTION_COUNT } from '../constants/dailyChallenge';
import { useDailyVerseNotification } from '../hooks/useDailyVerseNotification';
import { DAILY_POINTS_GOAL, loadProgress, getDisplayStreak, getPointsToday, isDailyDone } from '../constants/progress';
import DailyGoal from '../components/DailyGoal';
import { colors as c } from '../constants/theme';

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  useDailyVerseNotification();
  const [progress, setProgress] = useState(null);
  const streak = progress ? getDisplayStreak(progress) : 0;
  const dailyDone = progress ? isDailyDone(progress) : false;
  const pointsToday = progress ? getPointsToday(progress) : 0;

  useFocusEffect(useCallback(() => {
    let alive = true;
    const refresh = () => loadProgress().then((p) => { if (alive) setProgress(p); });
    refresh();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    const timer = setInterval(refresh, 60000);
    return () => { alive = false; subscription.remove(); clearInterval(timer); };
  }, []));

  const startDaily = () => router.push({ pathname: '/game', params: {
    teams: JSON.stringify([{ id: 0, name: 'Você', score: 0 }]),
    // O dia vai junto: se a partida virar a meia-noite, o compartilhamento
    // continua citando o desafio que foi de fato jogado.
    questions: JSON.stringify(getDailyQuestions()), daily: '1', day: String(getDayKey()),
  } });

  return (
    <View style={s.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.content, {
          paddingTop: insets.top + 32,
          paddingBottom: insets.bottom + 24,
        }]}
      >
        <View style={s.main}>
          <View style={s.identity}>
            <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.emblemRing}>
              <LinearGradient colors={['#243B57', '#14223A']} style={s.emblem}>
                <Icon name="sword-cross" size={58} color={c.gold} />
                <Icon name="book-open-page-variant-outline" size={25} color={c.text} />
              </LinearGradient>
            </View>
            <Text accessibilityRole="header" style={s.title}>Duelo<Text style={s.titleAccent}>{'\n'}Bíblico</Text></Text>
            <Text style={s.subtitle}>Conheça a Palavra.{'\n'}Desafie quem você ama.</Text>
          </View>

          <View style={s.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Iniciar batalha"
              accessibilityHint="Escolha entre jogar sozinho ou em grupo"
              onPress={() => router.push('/setup')}
              style={({ pressed }) => [s.primary, pressed && s.pressed]}
            >
              <Icon name="sword-cross" size={23} color={c.background} />
              <Text style={s.primaryText}>Iniciar batalha</Text>
              <Icon name="arrow-right" size={21} color={c.background} />
            </Pressable>
            <Text style={s.modeHint}>Jogue sozinho ou em grupo</Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={dailyDone ? 'Desafio do dia concluído. Jogar novamente' : 'Desafio do dia'}
              onPress={startDaily}
              style={({ pressed }) => [s.daily, pressed && s.pressed]}
            >
              <Icon name={dailyDone ? 'check-circle-outline' : 'calendar-star'} size={25} color={dailyDone ? c.mint : c.gold} />
              <View style={s.dailyCopy}>
                <Text style={s.dailyTitle}>Desafio do dia</Text>
                <Text style={s.dailyDescription}>{dailyDone ? 'Concluído hoje · Jogar de novo' : `${DAILY_QUESTION_COUNT} perguntas novas a cada dia`}</Text>
              </View>
              <Icon name="chevron-right" size={22} color={c.muted} />
            </Pressable>
            {progress && <DailyGoal points={pointsToday} goal={DAILY_POINTS_GOAL} style={s.goal} />}
            {streak > 0 && (
              <View accessible accessibilityLabel={`${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'} jogando`} style={s.streak}>
                <Icon name="fire" size={16} color={c.gold} />
                <Text style={s.streakText}>{streak} {streak === 1 ? 'dia seguido' : 'dias seguidos'}</Text>
              </View>
            )}
          </View>
        </View>
        <Text style={s.footer}>Que a sabedoria seja sua espada.</Text>
        <View style={s.legalLinks}>
          <Pressable accessibilityRole="link" onPress={() => router.push('/privacy')}>
            <Text style={s.legalText}>Privacidade</Text>
          </Pressable>
          <Text style={s.legalDivider}>·</Text>
          <Pressable accessibilityRole="link" onPress={() => router.push('/support')}>
            <Text style={s.legalText}>Suporte</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  content: { flexGrow: 1, paddingHorizontal: 28, width: '100%', maxWidth: 460, alignSelf: 'center' },
  main: { flexGrow: 1, justifyContent: 'center', paddingVertical: 20 },
  identity: { alignItems: 'center', marginBottom: 40 },
  emblemRing: { padding: 9, borderRadius: 45, borderWidth: 1, borderColor: '#29364A', marginBottom: 24 },
  emblem: { width: 112, height: 112, borderRadius: 36, alignItems: 'center', justifyContent: 'center', gap: 2 },
  title: { color: c.text, fontSize: 45, lineHeight: 49, fontWeight: '800', textAlign: 'center', letterSpacing: -1.4 },
  titleAccent: { color: c.gold },
  subtitle: { color: c.muted, fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: 16 },
  actions: { width: '100%' },
  primary: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 17, backgroundColor: c.gold, borderRadius: 18, borderBottomWidth: 3, borderBottomColor: c.goldDark },
  primaryText: { flex: 1, color: c.background, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  pressed: { opacity: 0.82 },
  modeHint: { color: c.muted, fontSize: 12, textAlign: 'center', marginTop: 11, marginBottom: 26 },
  daily: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 82, padding: 17, backgroundColor: c.surface, borderRadius: 18, borderWidth: 1, borderColor: c.border },
  dailyCopy: { flex: 1 },
  dailyTitle: { color: c.text, fontSize: 15, fontWeight: '700', marginBottom: 5 },
  dailyDescription: { color: c.muted, fontSize: 12, lineHeight: 18 },
  goal: { marginTop: 12 },
  streak: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginTop: 14 },
  streakText: { color: c.muted, fontSize: 12 },
  footer: { color: c.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', paddingTop: 24 },
  legalLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, paddingTop: 10 },
  legalText: { color: c.muted, fontSize: 11, textDecorationLine: 'underline' },
  legalDivider: { color: c.muted, fontSize: 11 },
});
