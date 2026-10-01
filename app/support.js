import { useRouter } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { colors as c } from '../constants/theme';
import { SUPPORT_EMAIL } from '../constants/legal';

export default function Support() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 28 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} style={s.back}>
          <Icon name="arrow-left" size={22} color={c.text} />
        </Pressable>
        <Text accessibilityRole="header" style={s.title}>Ajuda e suporte</Text>
        <Text style={s.intro}>Precisa de ajuda com o Duelo Bíblico ou encontrou um problema?</Text>
        <View style={s.card}>
          <Icon name="email-outline" size={29} color={c.gold} />
          <Text style={s.heading}>Fale com a gente</Text>
          <Text style={s.body}>Conte o que aconteceu e, se puder, informe o modelo do aparelho e a versão do app.</Text>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Suporte%20Duelo%20B%C3%ADblico`)} style={s.button}>
            <Text style={s.buttonText}>{SUPPORT_EMAIL}</Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="link" onPress={() => router.push('/privacy')} style={s.privacy}>
          <Text style={s.privacyText}>Política de privacidade</Text>
          <Icon name="arrow-right" size={18} color={c.gold} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 24 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 30 },
  title: { color: c.text, fontSize: 30, fontWeight: '800' },
  intro: { color: c.muted, fontSize: 15, lineHeight: 23, marginTop: 10, marginBottom: 28 },
  card: { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: 22, padding: 24, alignItems: 'center' },
  heading: { color: c.gold, fontSize: 19, fontWeight: '800', marginTop: 14 },
  body: { color: c.text, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  button: { backgroundColor: c.gold, paddingHorizontal: 18, paddingVertical: 14, borderRadius: 14, marginTop: 22 },
  buttonText: { color: c.background, fontWeight: '800', fontSize: 14 },
  privacy: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 22 },
  privacyText: { color: c.gold, fontSize: 14, fontWeight: '700' },
});
