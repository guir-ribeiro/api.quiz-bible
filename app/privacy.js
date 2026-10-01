import { useRouter } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { colors as c } from '../constants/theme';
import { PRIVACY_SECTIONS, SUPPORT_EMAIL } from '../constants/legal';

export default function Privacy() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 28 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} style={s.back}>
          <Icon name="arrow-left" size={22} color={c.text} />
        </Pressable>
        <Text accessibilityRole="header" style={s.title}>Política de privacidade</Text>
        <Text style={s.intro}>Como o Duelo Bíblico usa e protege informações.</Text>
        {PRIVACY_SECTIONS.map((section) => (
          <View key={section.title} style={s.section}>
            <Text style={s.heading}>{section.title}</Text>
            <Text style={s.body}>{section.body}</Text>
          </View>
        ))}
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} style={s.contact}>
          <Icon name="email-outline" size={18} color={c.gold} />
          <Text style={s.contactText}>{SUPPORT_EMAIL}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: 24 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 25 },
  title: { color: c.text, fontSize: 28, fontWeight: '800' },
  intro: { color: c.muted, fontSize: 15, lineHeight: 22, marginTop: 8, marginBottom: 20 },
  section: { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: 18, padding: 20, marginBottom: 12 },
  heading: { color: c.gold, fontSize: 16, fontWeight: '800', marginBottom: 9 },
  body: { color: c.text, fontSize: 14, lineHeight: 22 },
  contact: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingVertical: 18 },
  contactText: { color: c.gold, fontSize: 14, fontWeight: '700' },
});
