import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Head from 'expo-router/head';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { colors as c } from '../constants/theme';
import { challengeHeadline, decodeChallenge } from '../constants/challenge';
import { questions } from './questions';

// Destino do link "Desafie um amigo". Funciona no navegador (quem recebe
// ainda não tem o app) e dentro do app. As perguntas vêm do próprio link.

const ICON = require('../assets/images/landing/icon.png');

const TITLE = 'Te desafiaram no Duelo Bíblico';
const DESCRIPTION = 'Responda as mesmas perguntas bíblicas e veja quem acerta mais. Grátis, sem cadastro, direto no navegador.';

export default function Desafio() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const [name, setName] = useState('');
  // O HTML estático da web é gerado sem os parâmetros do link: o desafio só
  // é lido depois de montar, para a primeira renderização bater com ele.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const challenge = useMemo(() => (mounted ? decodeChallenge(params, questions) : null), [mounted, params]);

  return (
    <View style={st.screen}>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content="https://guiribeiro118-biblia-quiz.expo.app/og-image.jpg" />
      </Head>
      <ScrollView contentContainerStyle={[st.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 28 }]}>
        <Image source={ICON} style={st.icon} accessibilityIgnoresInvertColors />
        <Text style={st.brand}>DUELO BÍBLICO</Text>

        {mounted && (challenge ? (
          <ChallengeInvite challenge={challenge} name={name} onChangeName={setName} />
        ) : (
          <BrokenLink onPlay={() => router.replace('/setup')} />
        ))}

        <Pressable accessibilityRole="link" onPress={() => router.push('/baixar')} style={st.footerLink}>
          <Text style={st.footerText}>Grátis · Sem cadastro · Conheça o app</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

// Só existe com um desafio válido em mãos, então pode ler os dados dele.
function ChallengeInvite({ challenge, name, onChangeName }) {
  const router = useRouter();
  const { challenger } = challenge;
  const onAccept = () => router.push({
    pathname: '/game',
    params: {
      teams: JSON.stringify([{ id: 0, name: name.trim() || 'Você', score: 0 }]),
      questions: JSON.stringify(challenge.questions),
      challenge: JSON.stringify(challenger),
    },
  });
  const { title, subtitle } = challengeHeadline({
    challengerName: challenger.name,
    challengerHits: challenger.hits,
    total: challenger.total,
  });

  return (
    <View style={st.card}>
      <Icon name="sword-cross" size={40} color={c.gold} />
      <Text accessibilityRole="header" style={st.title}>{title}</Text>
      <Text style={st.subtitle}>{subtitle}</Text>

      {challenger.hits != null && (
        <View style={st.scorePill}>
          <Text style={st.scoreValue}>{challenger.hits}<Text style={st.scoreTotal}>/{challenger.total}</Text></Text>
          <Text style={st.scoreLabel}>acertos de {challenger.name || 'quem te desafiou'}</Text>
        </View>
      )}

      <Text style={st.rules}>Mesmas perguntas, na mesma ordem · 20 segundos cada</Text>

      <TextInput
        style={st.input}
        value={name}
        onChangeText={onChangeName}
        placeholder="Seu nome (opcional)"
        placeholderTextColor={c.muted}
        accessibilityLabel="Seu nome"
        maxLength={32}
        returnKeyType="go"
        onSubmitEditing={onAccept}
      />
      <Pressable
        accessibilityRole="button"
        onPress={onAccept}
        style={({ pressed }) => [st.primary, pressed && st.pressed]}
      >
        <Icon name="sword-cross" size={22} color={c.background} />
        <Text style={st.primaryText}>Aceitar o desafio</Text>
      </Pressable>
    </View>
  );
}

function BrokenLink({ onPlay }) {
  return (
    <View style={st.card}>
      <Icon name="link-variant-off" size={40} color={c.muted} />
      <Text accessibilityRole="header" style={st.title}>Este desafio não abriu</Text>
      <Text style={st.subtitle}>O link pode ter sido cortado ao ser copiado, ou ter perguntas que esta versão do app ainda não tem. Atualize o app ou peça para a pessoa enviar de novo.</Text>
      <Pressable accessibilityRole="button" onPress={onPlay} style={({ pressed }) => [st.primary, pressed && st.pressed]}>
        <Text style={st.primaryText}>Jogar uma partida</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  content: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 22, width: '100%', maxWidth: 480, alignSelf: 'center' },
  icon: { width: 64, height: 64, borderRadius: 16 },
  brand: { color: c.gold, fontSize: 13, fontWeight: '800', letterSpacing: 3, marginTop: 12, marginBottom: 24 },
  card: { width: '100%', alignItems: 'center', backgroundColor: c.surface, borderRadius: 24, borderWidth: 1, borderColor: c.border, padding: 24 },
  title: { color: c.text, fontSize: 28, lineHeight: 34, fontWeight: '800', textAlign: 'center', marginTop: 14 },
  subtitle: { color: c.muted, fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 8 },
  scorePill: { alignItems: 'center', marginTop: 20, paddingVertical: 12, paddingHorizontal: 28, borderRadius: 18, backgroundColor: 'rgba(245,199,107,0.1)', borderWidth: 1, borderColor: 'rgba(245,199,107,0.35)' },
  scoreValue: { color: c.gold, fontSize: 40, fontWeight: '900' },
  scoreTotal: { color: c.muted, fontSize: 22, fontWeight: '700' },
  scoreLabel: { color: c.muted, fontSize: 12, marginTop: 2 },
  rules: { color: c.muted, fontSize: 12, textAlign: 'center', marginTop: 18 },
  input: { width: '100%', minHeight: 50, marginTop: 18, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.elevated, color: c.text, fontSize: 16 },
  primary: { width: '100%', minHeight: 56, marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16, backgroundColor: c.gold, borderBottomWidth: 3, borderBottomColor: c.goldDark },
  primaryText: { color: c.background, fontSize: 18, fontWeight: '800' },
  pressed: { opacity: 0.85 },
  footerLink: { marginTop: 22, padding: 8 },
  footerText: { color: c.muted, fontSize: 13, textDecorationLine: 'underline' },
});
