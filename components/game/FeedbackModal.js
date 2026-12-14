import { useEffect, useRef } from 'react';
import { Animated, Modal, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colors as c } from '../../constants/theme';

const FEEDBACK_BG = { correct: '#1a4a1a', wrong: '#4a1a1a', timeout: '#4a2e00', skip: '#2a2a2a' };
const FEEDBACK_BORDER = { correct: c.mint, wrong: c.danger, timeout: '#ff9800', skip: '#888' };

// Aviso grande depois de cada resposta: acerto, erro, tempo esgotado ou
// pergunta pulada (ninguém acertou).
// `answer`: a resposta certa, quando a pergunta já acabou sem acerto.
export default function FeedbackModal({ visible, type, pts, teamName, isSolo, combo = 0, comboBonus = 0, answer = null }) {
  const reducedMotion = useReducedMotion();
  const anim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (reducedMotion) { anim.setValue(1); scaleAnim.setValue(1); return; }
    if (visible) {
      Animated.parallel([
        Animated.spring(anim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }),
      ]).start();
    } else {
      anim.setValue(0);
      scaleAnim.setValue(0.5);
    }
    return () => { anim.stopAnimation(); scaleAnim.stopAnimation(); };
  }, [visible, reducedMotion, anim, scaleAnim]);

  if (!visible) return null;

  const configs = {
    correct: {
      icon: <Ionicons name="checkmark-circle" size={90} color="#4caf50" />,
      title: 'CORRETO!',
      message: `+${pts} pontos para\n${teamName}`,
    },
    wrong: {
      icon: <Ionicons name="close-circle" size={90} color="#f44336" />,
      title: 'QUASE LÁ!',
      message: isSolo ? 'Cada pergunta é uma chance de aprender.' : 'O próximo time pode roubar a vez…',
    },
    timeout: {
      icon: <MaterialCommunityIcons name="timer-off" size={90} color="#ff9800" />,
      title: 'TEMPO ESGOTADO!',
      message: isSolo ? 'Respire. A próxima é uma nova chance.' : 'Passando para o próximo time…',
    },
    skip: {
      icon: <MaterialCommunityIcons name="skip-next-circle" size={90} color="#888" />,
      title: 'VAMOS APRENDER',
      message: 'Esta pergunta estará na revisão ao final.',
    },
  };

  const cfg = configs[type] || configs.correct;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [400, 0] });

  // O aviso some sozinho; o "voltar" do Android é ignorado enquanto isso.
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={() => {}}>
      <View style={modal.overlay}>
        <Animated.View style={[
          modal.content,
          {
            backgroundColor: FEEDBACK_BG[type],
            borderColor: FEEDBACK_BORDER[type],
            transform: [{ translateY }, { scale: scaleAnim }],
          },
        ]}>
          {cfg.icon}
          <Text style={modal.title}>{cfg.title}</Text>
          {answer ? (
            <>
              <View style={modal.answerBox}>
                <Text style={modal.answerLabel}>RESPOSTA CERTA</Text>
                <Text style={modal.answerTxt}>{answer}</Text>
              </View>
              <Text style={modal.note}>Ela volta na revisão do final.</Text>
            </>
          ) : (
            <Text style={modal.message}>{cfg.message}</Text>
          )}
          {type === 'correct' && combo >= 2 && (
            <View style={modal.combo}>
              <MaterialCommunityIcons name="lightning-bolt" size={18} color="#1a1200" />
              <Text style={modal.comboTxt}>
                {combo} seguidas!{comboBonus > 0 ? ` +${comboBonus} de bônus` : ''}
              </Text>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const modal = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '88%',
    borderRadius: 28,
    padding: 40,
    alignItems: 'center',
    borderWidth: 2,
  },
  title: {
    fontSize: 28,
    color: '#fff',
    fontWeight: '900',
    marginTop: 16,
    letterSpacing: 0,
    textAlign: 'center',
  },
  combo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: c.gold,
  },
  comboTxt: { color: '#1a1200', fontSize: 15, fontWeight: '900' },
  answerBox: {
    alignSelf: 'stretch',
    marginTop: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(76,175,80,0.16)',
    borderWidth: 1,
    borderColor: c.mint,
    alignItems: 'center',
  },
  answerLabel: { color: c.mint, fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  answerTxt: { color: '#fff', fontSize: 19, fontWeight: '800', marginTop: 6, textAlign: 'center', lineHeight: 26 },
  note: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginTop: 12, textAlign: 'center' },
  message: {
    fontSize: 17,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 24,
  },
});
