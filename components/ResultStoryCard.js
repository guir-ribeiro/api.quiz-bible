import { forwardRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { colors as c } from '../constants/theme';
import { formatDayKey, groupHeadline, rankPositions } from '../constants/share';

const ICON = require('../assets/images/landing/icon.png');
// Mesmo céu dourado da campanha da App Store (artifacts/app-store/assets).
const BACKGROUND = require('../assets/images/story-bg.jpg');

// Tamanho lógico do cartão: 9:16, capturado em 1080×1920 (formato dos
// Stories). O conteúdo importante fica longe do topo e da base, onde o
// Instagram desenha a barra de progresso e o campo de resposta.
export const STORY_WIDTH = 360;
export const STORY_HEIGHT = 640;

const CREAM = '#FFF6E6';
const MEDAL_COLORS = [c.gold, '#C9CED6', '#D08B4C'];
const MAX_ROWS = 4;

// Título em duas linhas, no tom das peças da campanha ("Cada partida, /
// uma conquista."): a primeira em creme, a segunda em dourado.
export function soloHeadline(hits, total, daily) {
  if (total > 0 && hits === total) return ['Gabaritei', daily ? 'o desafio!' : `${total} de ${total}!`];
  return [`Acertei ${hits} de ${total}.`, 'Consegue mais?'];
}

function ResultGrid({ results }) {
  // Até 5 perguntas, quadrados grandes; partidas de 10 ou 20, menores e em
  // linhas de 10.
  const big = results.length <= 5;
  const size = big ? 34 : 22;
  return (
    <View style={[s.grid, { maxWidth: big ? undefined : 10 * size + 9 * 5, gap: big ? 7 : 5 }]}>
      {results.map((ok, i) => (
        <View key={i} style={[s.cell, { width: size, height: size, borderRadius: big ? 9 : 6 }, ok ? s.cellHit : s.cellMiss]}>
          <Icon name={ok ? 'check-bold' : 'close-thick'} size={big ? 16 : 12} color={ok ? '#0E3B2A' : '#4A1418'} />
        </View>
      ))}
    </View>
  );
}

// Cartão do fim de partida para postar nos Stories.
//   variant 'daily' — Desafio do Dia: data, grade e sequência
//   variant 'solo'  — partida livre sozinho
//   variant 'group' — partida em grupo: o placar
// Sem link (imagem não tem link clicável): o rodapé pede para procurar o
// app pelo nome na loja.
const ResultStoryCard = forwardRef(function ResultStoryCard(
  { variant, dayKey, results = [], streak = 0, hits = 0, total = 0, ranking = [] },
  ref,
) {
  const isGroup = variant === 'group';
  const daily = variant === 'daily';
  const [line1, line2] = isGroup ? groupHeadline(ranking) : soloHeadline(hits, total, daily);
  const day = formatDayKey(dayKey);
  const positions = rankPositions(ranking);
  const subtitle = isGroup
    ? `Duelo em grupo · ${ranking.length} ${ranking.length === 1 ? 'time' : 'times'} · ${total} perguntas.`
    : daily
      ? `Desafio do Dia${day ? ` · ${day}` : ''} · as mesmas perguntas para todo mundo.`
      : `Quiz bíblico · ${total} perguntas.`;

  return (
    <View ref={ref} collapsable={false} style={s.frame}>
      {/* Largura e altura explícitas: só absoluteFill faz o react-native-web
          usar o tamanho natural da foto e mostrar apenas um recorte dela. */}
      <Image source={BACKGROUND} style={s.background} resizeMode="cover" />
      {/* Escurece o céu atrás do texto e a base atrás do rodapé */}
      <LinearGradient
        colors={['rgba(8,14,28,0.88)', 'rgba(8,14,28,0.35)', 'rgba(8,14,28,0)', 'rgba(8,14,28,0.6)']}
        locations={[0, 0.36, 0.6, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={s.content}>
        <View style={s.brand}>
          <Image source={ICON} style={s.brandIcon} />
          <Text style={s.brandName}>DUELO BÍBLICO</Text>
        </View>
        <View style={s.brandRule} />

        <Text style={[s.title, isGroup && s.titleGroup]} numberOfLines={1}>{line1}</Text>
        <Text style={[s.title, { color: c.gold }]} numberOfLines={1}>{line2}</Text>
        <Text style={s.subtitle}>{subtitle}</Text>
        <View style={s.accent} />

        <View style={s.spacer} />

        {isGroup ? (
          <View style={[s.card, s.rankCard]}>
            <Text style={s.cardLabel}>🏆  CLASSIFICAÇÃO  🏆</Text>
            {ranking.slice(0, MAX_ROWS).map((team, i) => {
              const pos = positions[i];
              const top = pos === 0;
              return (
                <View key={`${team.name}-${i}`} style={[s.rankRow, i === 0 && { marginTop: 8 }, top && s.rankRowFirst]}>
                  <View style={[s.rankPos, { borderColor: MEDAL_COLORS[pos] ?? c.border }]}>
                    <Text style={[s.rankPosText, { color: MEDAL_COLORS[pos] ?? c.muted }]}>{pos + 1}º</Text>
                  </View>
                  <Text style={[s.rankName, top && { color: '#fff', fontWeight: '900' }]} numberOfLines={1}>{team.name}</Text>
                  <Text style={[s.rankScore, top && { color: c.gold }]}>{team.score}<Text style={s.rankPts}> pts</Text></Text>
                </View>
              );
            })}
            {ranking.length > MAX_ROWS && <Text style={s.rankMore}>+{ranking.length - MAX_ROWS} times</Text>}
          </View>
        ) : (
          <View style={s.card}>
            <Text style={s.cardLabel}>★  SEU RESULTADO  ★</Text>
            <Text style={s.score}>
              {hits}<Text style={s.scoreTotal}>/{total}</Text>
            </Text>
            {results.length > 0 && <ResultGrid results={results} />}
            {daily && streak >= 2 && (
              <View style={s.streak}>
                <Icon name="fire" size={15} color="#ff9800" />
                <Text style={s.streakText}>{streak} DIAS SEGUIDOS</Text>
              </View>
            )}
          </View>
        )}

        <View style={s.spacer} />

        <View style={s.cta}>
          <Icon name="sword-cross" size={18} color={c.background} />
          <Text style={s.ctaText}>Baixe grátis o Duelo Bíblico</Text>
        </View>
        <Text style={s.stores}>Google Play · App Store</Text>
      </View>
    </View>
  );
});

export default ResultStoryCard;

const s = StyleSheet.create({
  frame: { width: STORY_WIDTH, height: STORY_HEIGHT, backgroundColor: c.background, overflow: 'hidden' },
  background: { position: 'absolute', top: 0, left: 0, width: STORY_WIDTH, height: STORY_HEIGHT },
  content: { flex: 1, paddingTop: 60, paddingBottom: 86, paddingHorizontal: 26 },

  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 30, height: 30, borderRadius: 7 },
  brandName: { color: CREAM, fontSize: 13, fontWeight: '600', letterSpacing: 1.2 },
  brandRule: { height: 1, backgroundColor: 'rgba(255,246,230,0.55)', marginTop: 12, marginBottom: 20 },

  title: { color: CREAM, fontSize: 35, lineHeight: 39, fontWeight: '900', letterSpacing: -0.8, flexShrink: 0 },
  // Nome de time pode ter até 32 letras: uma linha só, com reticências.
  titleGroup: { fontSize: 31, lineHeight: 37 },
  subtitle: { flexShrink: 0, color: CREAM, fontSize: 13, lineHeight: 18, marginTop: 10, opacity: 0.9 },
  accent: { width: 38, height: 4, borderRadius: 2, backgroundColor: c.gold, marginTop: 14 },

  spacer: { flex: 1 },

  card: {
    alignSelf: 'center',
    width: '78%',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(245,199,107,0.6)',
    backgroundColor: 'rgba(11,20,38,0.8)',
  },
  cardLabel: { color: c.gold, fontSize: 11, fontWeight: '900', letterSpacing: 1.6 },
  score: { color: '#fff', fontSize: 64, lineHeight: 72, fontWeight: '900', marginTop: 2 },
  scoreTotal: { color: 'rgba(255,255,255,0.45)', fontSize: 30 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 },
  cell: { alignItems: 'center', justifyContent: 'center' },
  cellHit: { backgroundColor: c.mint },
  cellMiss: { backgroundColor: c.danger },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 14, backgroundColor: 'rgba(255,152,0,0.14)', borderWidth: 1, borderColor: 'rgba(255,152,0,0.45)', borderRadius: 30, paddingHorizontal: 13, paddingVertical: 6 },
  streakText: { color: '#ff9800', fontSize: 11, fontWeight: '900', letterSpacing: 1 },

  rankCard: { width: '90%', alignItems: 'stretch', paddingHorizontal: 12 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5, paddingHorizontal: 6, borderRadius: 12, marginTop: 3 },
  rankRowFirst: { backgroundColor: 'rgba(245,199,107,0.12)' },
  rankPos: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  rankPosText: { fontSize: 11, fontWeight: '900' },
  rankName: { flex: 1, color: c.text, fontSize: 15, fontWeight: '700' },
  rankScore: { color: c.text, fontSize: 16, fontWeight: '900' },
  rankPts: { color: c.muted, fontSize: 11, fontWeight: '700' },
  rankMore: { color: c.muted, fontSize: 12, textAlign: 'center', marginTop: 4 },

  cta: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: c.gold, borderRadius: 14, borderBottomWidth: 3, borderBottomColor: c.goldDark, paddingHorizontal: 20, paddingVertical: 12 },
  ctaText: { color: c.background, fontSize: 15, fontWeight: '900' },
  stores: { color: CREAM, fontSize: 11, textAlign: 'center', marginTop: 8, opacity: 0.8, letterSpacing: 0.5 },
});
