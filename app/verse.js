import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { getVerseOfTheDay } from '../constants/verses';
import { dayKeyToDate, isDayKey } from '../constants/dailyChallenge';
import { colors as c } from '../constants/theme';

// A notificação abre /verse?date=20260829; sem data válida, vale hoje.
function dateFromParam(value) {
  return isDayKey(value) ? dayKeyToDate(value) : new Date();
}

export default function Verse() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { date } = useLocalSearchParams();
  const verse = useMemo(() => getVerseOfTheDay(dateFromParam(date)), [date]);
  const cardRef = useRef(null);
  const [sharing, setSharing] = useState(false);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const shareVerse = async () => {
    if (sharing) return;
    setSharing(true);
    const message = `“${verse.text}”\n\n${verse.ref}\n\nDuelo Bíblico`;
    try {
      if (Platform.OS !== 'web' && cardRef.current && await Sharing.isAvailableAsync()) {
        const uri = await captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1920 });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Compartilhar versículo' });
      } else {
        await Share.share({ message, title: verse.ref });
      }
    } catch (error) {
      if (error?.message !== 'User did not share') Alert.alert('Não foi possível compartilhar', 'Tente novamente em alguns instantes.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.topbar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={goBack} style={styles.back}><Icon name="arrow-left" size={22} color={c.text} /></Pressable>
          <Text style={styles.topTitle}>Versículo do dia</Text>
          <View style={styles.topSpace} />
        </View>

        <Text style={styles.kicker}>UMA PAUSA PARA A ALMA</Text>
        <Text style={styles.heading}>Palavra para hoje</Text>
        <Text style={styles.intro}>Leia, guarde no coração e compartilhe com alguém.</Text>

        <View ref={cardRef} collapsable={false} style={styles.cardWrap}>
          <LinearGradient colors={['#243F63', '#12223A']} style={styles.card}>
            <View style={styles.cardMark}><Icon name="format-quote-open" size={32} color={c.gold} /></View>
            <Text style={styles.verseText}>{verse.text}</Text>
            <View style={styles.rule} />
            <Text style={styles.reference}>{verse.ref}</Text>
            <Text style={styles.signature}>DUELO BÍBLICO</Text>
          </LinearGradient>
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Compartilhar versículo como imagem" onPress={shareVerse} style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}>
          <Icon name="share-variant" size={21} color={c.background} />
          <Text style={styles.shareText}>{sharing ? 'Preparando…' : 'Compartilhar versículo'}</Text>
        </Pressable>
        <Text style={styles.shareHint}>O sistema de compartilhamento permite enviar para Stories, WhatsApp e outras redes.</Text>

        <Pressable accessibilityRole="button" onPress={() => router.push('/setup')} style={({ pressed }) => [styles.quizButton, pressed && styles.pressed]}>
          <Icon name="sword-cross" size={20} color={c.gold} /><Text style={styles.quizText}>Fazer o desafio do dia</Text><Icon name="arrow-right" size={20} color={c.gold} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  content: { paddingHorizontal: 22, width: '100%', maxWidth: 620, alignSelf: 'center' },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 36 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
  topSpace: { width: 44 }, topTitle: { color: c.text, fontSize: 16, fontWeight: '700' },
  kicker: { color: c.gold, fontSize: 10, fontWeight: '800', letterSpacing: 1.7, textAlign: 'center' },
  heading: { color: c.text, fontSize: 32, fontWeight: '800', textAlign: 'center', letterSpacing: -0.7, marginTop: 10 },
  intro: { color: c.muted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, marginBottom: 25 },
  cardWrap: { width: '100%', borderRadius: 28, overflow: 'hidden' },
  card: { minHeight: 430, padding: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#365473', borderRadius: 28 },
  cardMark: { width: 58, height: 58, borderRadius: 20, backgroundColor: '#302B25', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  verseText: { color: c.text, fontSize: 22, lineHeight: 34, fontWeight: '600', textAlign: 'center' },
  rule: { width: 48, height: 2, backgroundColor: c.gold, marginVertical: 25 },
  reference: { color: c.gold, fontSize: 17, fontWeight: '800' },
  signature: { color: c.muted, fontSize: 9, letterSpacing: 1.8, marginTop: 28 },
  shareButton: { minHeight: 56, marginTop: 18, borderRadius: 16, backgroundColor: c.gold, borderBottomWidth: 3, borderBottomColor: c.goldDark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  shareText: { color: c.background, fontSize: 16, fontWeight: '800' },
  shareHint: { color: c.muted, textAlign: 'center', fontSize: 11, lineHeight: 17, marginTop: 10 },
  quizButton: { minHeight: 52, marginTop: 20, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 17 },
  quizText: { flex: 1, color: c.text, fontSize: 14, fontWeight: '700', textAlign: 'center' }, pressed: { opacity: 0.8 },
});
