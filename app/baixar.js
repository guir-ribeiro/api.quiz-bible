import { useEffect, useState } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Head from 'expo-router/head';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { colors as c } from '../constants/theme';
import { STORE_URLS } from '../constants/appUpdate';
import { DOWNLOAD_URL } from '../constants/share';

// Página de download — destino do link do compartilhamento do Desafio do
// Dia (constants/share.js). Quem chega aqui geralmente veio de um desafio
// no WhatsApp, então a página precisa convencer em poucos segundos:
// captura real do jogo, o botão da loja certa em destaque e, no computador,
// um QR code para abrir no celular.
//
// Só use fatos verdadeiros aqui (sem avaliações ou números inventados).

const ICON = require('../assets/images/landing/icon.png');
const SHOT_GAME = require('../assets/images/landing/game.jpg');
const SHOT_RESULT = require('../assets/images/landing/result.jpg');
const QR = require('../assets/images/landing/qr-baixar.png');

const TITLE = 'Duelo Bíblico — quiz bíblico grátis para jogar em família';
const DESCRIPTION = 'Te desafiaram? Responda as 5 perguntas do Desafio do Dia, as mesmas para todo mundo, e compare. Grátis, sem cadastro, para Android e iPhone.';

const STATS = [
  { value: '1.097', label: 'perguntas' },
  { value: '8', label: 'temas' },
  { value: '8', label: 'times por partida' },
];

const FEATURES = [
  { icon: 'calendar-star', title: 'Desafio do Dia', body: '5 perguntas novas todo dia, as mesmas para todo mundo. Dá para comparar o resultado com a família e os amigos.' },
  { icon: 'sword-cross', title: 'Desafie um amigo', body: 'Mande um link com as suas perguntas. Quem recebe joga as mesmas, até pelo navegador, e vocês comparam o placar.' },
  { icon: 'account-group', title: 'Jogue em grupo', body: 'Até 8 times no mesmo celular. Errou? A vez passa para o próximo, que pode roubar os pontos.' },
  { icon: 'bookmark-multiple-outline', title: 'Escolha o tema', body: 'Vida de Jesus, Profetas, Juízes e reis e mais: jogue a Bíblia toda ou só o que está estudando. No fim, veja a resposta certa do que errou.' },
];

const STEPS = [
  { n: '1', text: 'Baixe o Duelo Bíblico. É grátis e não pede cadastro.' },
  { n: '2', text: 'Toque em Desafio do Dia e responda as 5 perguntas de hoje.' },
  { n: '3', text: 'Compartilhe sua grade e veja quem conhece mais a Bíblia.' },
];

function detectPlatform() {
  if (Platform.OS === 'android' || Platform.OS === 'ios') return Platform.OS;
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  return null;
}

const STORES = {
  android: { icon: 'google-play', top: 'DISPONÍVEL NO', name: 'Google Play' },
  ios: { icon: 'apple', top: 'BAIXAR NA', name: 'App Store' },
};

function StoreButton({ store, primary, onPress }) {
  const s = STORES[store];
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Baixar o Duelo Bíblico ${store === 'ios' ? 'na App Store' : 'no Google Play'}`}
      onPress={onPress}
      style={({ pressed, hovered }) => [st.store, primary ? st.storePrimary : st.storeSecondary, hovered && st.storeHover, pressed && st.pressed]}
    >
      <Icon name={s.icon} size={28} color={primary ? c.background : c.text} />
      <View>
        <Text style={[st.storeTop, primary && { color: c.background }]}>{s.top}</Text>
        <Text style={[st.storeName, primary && { color: c.background }]}>{s.name}</Text>
      </View>
    </Pressable>
  );
}

function Phone({ source, width, style }) {
  const height = width * (2778 / 1284);
  return (
    <View style={[st.phone, { width: width + 16, height: height + 16, borderRadius: width * 0.16 }, style]}>
      <Image source={source} accessibilityIgnoresInvertColors style={{ width, height, borderRadius: width * 0.13 }} resizeMode="cover" />
    </View>
  );
}

export default function Download() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [platform, setPlatform] = useState(null);
  const [showSticky, setShowSticky] = useState(false);

  // Plataforma e largura só valem depois de montar no navegador: o HTML
  // estático é gerado no build, sem tela nem userAgent, e a primeira
  // renderização no navegador precisa ser idêntica a ele (senão o React
  // acusa erro de hidratação). Por isso começamos no layout de celular.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setPlatform(detectPlatform()); setMounted(true); }, []);

  const wide = mounted && width >= 920;
  const isMobile = platform === 'android' || platform === 'ios';
  const order = platform === 'ios' ? ['ios', 'android'] : ['android', 'ios'];
  const open = (store) => Linking.openURL(STORE_URLS[store]);

  const ctas = (
    <View style={[st.ctaRow, !wide && { justifyContent: 'center' }]}>
      {(isMobile ? [platform] : order).map((store, i) => (
        <StoreButton key={store} store={store} primary={i === 0} onPress={() => open(store)} />
      ))}
    </View>
  );

  return (
    <View style={st.screen}>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={DOWNLOAD_URL} />
        <meta property="og:title" content="Te desafiaram no Duelo Bíblico" />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content="https://guiribeiro118-biblia-quiz.expo.app/og-image.jpg" />
        <meta property="og:locale" content="pt_BR" />
        <meta name="theme-color" content={c.background} />
      </Head>

      <ScrollView
        onScroll={(e) => setShowSticky(isMobile && e.nativeEvent.contentOffset.y > 520)}
        scrollEventThrottle={64}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + (isMobile ? 96 : 24) }}
      >
        {/* Topo */}
        <View style={[st.wrap, st.nav]}>
          <Image source={ICON} style={st.navIcon} accessibilityIgnoresInvertColors />
          <Text style={st.navName}>Duelo Bíblico</Text>
        </View>

        {/* Hero */}
        <View style={[st.wrap, st.hero, wide && st.heroWide]}>
          <View style={[st.heroText, wide && { flex: 1, alignItems: 'flex-start' }]}>
            <View style={st.pill}>
              <Icon name="sword-cross" size={14} color={c.gold} />
              <Text style={st.pillText}>TE DESAFIARAM? ACEITE O DUELO</Text>
            </View>
            <Text accessibilityRole="header" style={[st.h1, wide ? st.h1Wide : { textAlign: 'center' }]}>
              Quanto você conhece da <Text style={{ color: c.gold }}>Bíblia</Text>?
            </Text>
            <Text style={[st.lead, !wide && { textAlign: 'center' }]}>
              Responda o Desafio do Dia: 5 perguntas, as mesmas para todo mundo. Depois é só comparar o resultado com quem te chamou.
            </Text>
            {ctas}
            <View style={[st.trust, !wide && { justifyContent: 'center' }]}>
              {['Grátis', 'Sem cadastro', 'Android e iPhone'].map((t) => (
                <View key={t} style={st.trustItem}>
                  <Icon name="check-circle" size={16} color={c.mint} />
                  <Text style={st.trustText}>{t}</Text>
                </View>
              ))}
            </View>

            {wide && !isMobile && (
              <View style={st.qrCard}>
                <Image source={QR} style={st.qr} accessibilityLabel="QR code para baixar o Duelo Bíblico" />
                <View style={{ flex: 1 }}>
                  <Text style={st.qrTitle}>Está no computador?</Text>
                  <Text style={st.qrBody}>Aponte a câmera do celular para o código e baixe direto na sua loja.</Text>
                </View>
              </View>
            )}
          </View>

          <View style={[st.phones, wide && { flex: 1 }]}>
            <Phone source={SHOT_RESULT} width={wide ? 210 : 150} style={st.phoneBack} />
            <Phone source={SHOT_GAME} width={wide ? 250 : 190} style={st.phoneFront} />
          </View>
        </View>

        {/* Números */}
        <View style={[st.wrap, st.stats]}>
          {STATS.map((s) => (
            <View key={s.label} style={st.stat}>
              <Text style={st.statValue}>{s.value}</Text>
              <Text style={st.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Recursos */}
        <View style={st.wrap}>
          <Text style={st.kicker}>POR QUE AS FAMÍLIAS JOGAM</Text>
          <Text accessibilityRole="header" style={st.h2}>Diversão que ensina a Palavra</Text>
          <View style={st.grid}>
            {FEATURES.map((f) => (
              <View key={f.title} style={[st.feature, { width: wide ? '48.5%' : '100%' }]}>
                <View style={st.featureIcon}><Icon name={f.icon} size={24} color={c.gold} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={st.featureTitle}>{f.title}</Text>
                  <Text style={st.featureBody}>{f.body}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Como aceitar o desafio */}
        <View style={st.wrap}>
          <Text style={st.kicker}>EM MENOS DE 2 MINUTOS</Text>
          <Text accessibilityRole="header" style={st.h2}>Como aceitar o desafio</Text>
          <View style={[st.steps, wide && { flexDirection: 'row' }]}>
            {STEPS.map((s) => (
              <View key={s.n} style={[st.step, wide && { flex: 1 }]}>
                <View style={st.stepNum}><Text style={st.stepNumText}>{s.n}</Text></View>
                <Text style={st.stepText}>{s.text}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Chamada final */}
        <View style={st.wrap}>
          <View style={st.final}>
            <Image source={ICON} style={st.finalIcon} accessibilityIgnoresInvertColors />
            <Text style={st.finalTitle}>Seu primeiro duelo começa agora</Text>
            <Text style={st.finalBody}>Baixe grátis e jogue o Desafio do Dia de hoje.</Text>
            <View style={[st.ctaRow, { justifyContent: 'center' }]}>
              {(isMobile ? [platform] : order).map((store, i) => (
                <StoreButton key={store} store={store} primary={i === 0} onPress={() => open(store)} />
              ))}
            </View>
          </View>
        </View>

        <View style={[st.wrap, st.footer]}>
          <Text style={st.footerText}>Gratuito, com anúncios · Sem cadastro</Text>
          <View style={st.footerLinks}>
            <Pressable accessibilityRole="link" onPress={() => router.push('/privacy')}><Text style={st.footerLink}>Privacidade</Text></Pressable>
            <Text style={st.footerText}>·</Text>
            <Pressable accessibilityRole="link" onPress={() => router.push('/support')}><Text style={st.footerLink}>Suporte</Text></Pressable>
          </View>
        </View>
      </ScrollView>

      {/* No celular, o botão da loja acompanha a rolagem depois do topo */}
      {isMobile && showSticky && (
        <View style={[st.sticky, { paddingBottom: insets.bottom + 12 }]}>
          <Image source={ICON} style={st.stickyIcon} accessibilityIgnoresInvertColors />
          <View style={{ flex: 1 }}>
            <Text style={st.stickyTitle}>Duelo Bíblico</Text>
            <Text style={st.stickySub}>Grátis · Sem cadastro</Text>
          </View>
          <Pressable accessibilityRole="link" onPress={() => open(platform)} style={({ pressed }) => [st.stickyBtn, pressed && st.pressed]}>
            <Text style={st.stickyBtnText}>Baixar</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  wrap: { width: '100%', maxWidth: 1080, alignSelf: 'center', paddingHorizontal: 22 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },

  nav: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 18, paddingBottom: 8 },
  navIcon: { width: 34, height: 34, borderRadius: 9 },
  navName: { color: c.text, fontSize: 16, fontWeight: '800' },

  hero: { paddingTop: 28, paddingBottom: 12, gap: 36 },
  heroWide: { flexDirection: 'row', alignItems: 'center', paddingTop: 48, gap: 48 },
  heroText: { alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(245,199,107,0.1)', borderWidth: 1, borderColor: 'rgba(245,199,107,0.35)', borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7 },
  pillText: { color: c.gold, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  h1: { color: c.text, fontSize: 38, lineHeight: 44, fontWeight: '900', marginTop: 18, letterSpacing: -0.5 },
  h1Wide: { fontSize: 56, lineHeight: 62, letterSpacing: -1 },
  lead: { color: c.muted, fontSize: 17, lineHeight: 26, marginTop: 16, maxWidth: 520 },

  ctaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 26 },
  store: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 60, paddingHorizontal: 20, borderRadius: 14, minWidth: 196 },
  storePrimary: { backgroundColor: c.gold, borderBottomWidth: 3, borderBottomColor: c.goldDark },
  storeSecondary: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  storeHover: { transform: [{ translateY: -2 }] },
  storeTop: { color: c.muted, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  storeName: { color: c.text, fontSize: 19, fontWeight: '900', marginTop: -1 },

  trust: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 18 },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trustText: { color: c.text, fontSize: 13, fontWeight: '600' },

  qrCard: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 30, padding: 14, paddingRight: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, maxWidth: 420 },
  qr: { width: 96, height: 96, borderRadius: 8 },
  qrTitle: { color: c.text, fontSize: 15, fontWeight: '800' },
  qrBody: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },

  phones: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', minHeight: 300 },
  phone: { backgroundColor: '#05090F', padding: 8, borderWidth: 1, borderColor: '#2B3C55' },
  phoneBack: { marginRight: -46, marginBottom: 28, opacity: 0.55, transform: [{ rotate: '-6deg' }] },
  phoneFront: { transform: [{ rotate: '3deg' }] },

  stats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 44, marginBottom: 8, paddingVertical: 22, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: c.gold, fontSize: 30, fontWeight: '900' },
  statLabel: { color: c.muted, fontSize: 13, marginTop: 2, textAlign: 'center' },

  kicker: { color: c.gold, fontSize: 12, fontWeight: '900', letterSpacing: 1.4, textAlign: 'center', marginTop: 56 },
  h2: { color: c.text, fontSize: 28, lineHeight: 34, fontWeight: '900', textAlign: 'center', marginTop: 8, marginBottom: 26 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  feature: { flexDirection: 'row', gap: 16, padding: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 20 },
  featureIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: 'rgba(245,199,107,0.1)', alignItems: 'center', justifyContent: 'center' },
  featureTitle: { color: c.text, fontSize: 17, fontWeight: '800' },
  featureBody: { color: c.muted, fontSize: 14, lineHeight: 21, marginTop: 5 },

  steps: { gap: 14 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 18, borderWidth: 1, borderColor: c.border },
  stepNum: { width: 36, height: 36, borderRadius: 18, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: c.background, fontSize: 16, fontWeight: '900' },
  stepText: { flex: 1, color: c.text, fontSize: 15, lineHeight: 22 },

  final: { alignItems: 'center', marginTop: 64, paddingVertical: 40, paddingHorizontal: 16, backgroundColor: c.surface, borderRadius: 28, borderWidth: 1, borderColor: 'rgba(245,199,107,0.35)' },
  finalIcon: { width: 72, height: 72, borderRadius: 18 },
  finalTitle: { color: c.text, fontSize: 26, lineHeight: 32, fontWeight: '900', textAlign: 'center', marginTop: 18, paddingHorizontal: 12 },
  finalBody: { color: c.muted, fontSize: 15, textAlign: 'center', marginTop: 8 },

  footer: { alignItems: 'center', gap: 8, paddingVertical: 36 },
  footerText: { color: c.muted, fontSize: 12, textAlign: 'center' },
  footerLinks: { flexDirection: 'row', gap: 8 },
  footerLink: { color: c.gold, fontSize: 13, fontWeight: '700' },

  sticky: { position: Platform.OS === 'web' ? 'fixed' : 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12, backgroundColor: 'rgba(11,20,38,0.96)', borderTopWidth: 1, borderTopColor: c.border },
  stickyIcon: { width: 42, height: 42, borderRadius: 11 },
  stickyTitle: { color: c.text, fontSize: 15, fontWeight: '800' },
  stickySub: { color: c.muted, fontSize: 12, marginTop: 1 },
  stickyBtn: { backgroundColor: c.gold, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  stickyBtnText: { color: c.background, fontSize: 15, fontWeight: '900' },
});
