import { useEffect } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { colors as c } from '../constants/theme';
import { STORE_URLS } from '../constants/appUpdate';

// Destino do link que vai no compartilhamento do Desafio do Dia
// (constants/share.js). Quem abre no celular é levado direto para a loja
// do seu sistema; no computador, ou se o redirecionamento falhar, vê os
// dois botões.
function storeForThisBrowser() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return STORE_URLS.android;
  if (/iphone|ipad|ipod/i.test(ua)) return STORE_URLS.ios;
  return null;
}

export default function Download() {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const url = storeForThisBrowser();
    if (url) window.location.replace(url);
  }, []);

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 28 }]}>
        <Icon name="sword-cross" size={44} color={c.gold} style={{ alignSelf: 'center' }} />
        <Text accessibilityRole="header" style={s.title}>Duelo Bíblico</Text>
        <Text style={s.intro}>
          Quiz bíblico para jogar sozinho ou com a família. Todo dia um desafio novo, com as mesmas perguntas para todo mundo.
        </Text>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(STORE_URLS.android)} style={s.button}>
          <Icon name="google-play" size={22} color={c.background} />
          <Text style={s.buttonText}>Baixar no Google Play</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(STORE_URLS.ios)} style={s.button}>
          <Icon name="apple" size={22} color={c.background} />
          <Text style={s.buttonText}>Baixar na App Store</Text>
        </Pressable>
        <Text style={s.note}>Gratuito · não precisa criar conta</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24 },
  title: { color: c.text, fontSize: 32, fontWeight: '800', textAlign: 'center', marginTop: 16 },
  intro: { color: c.muted, fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: 12, marginBottom: 32 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 56, backgroundColor: c.gold, borderRadius: 16, borderBottomWidth: 3, borderBottomColor: c.goldDark, marginBottom: 14 },
  buttonText: { color: c.background, fontWeight: '800', fontSize: 16 },
  note: { color: c.muted, fontSize: 13, textAlign: 'center', marginTop: 8 },
});
