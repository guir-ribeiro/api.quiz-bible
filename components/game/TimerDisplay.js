import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colors as c } from '../../constants/theme';

// Abaixo disto o cronômetro pulsa, vibra e faz "tique" a cada segundo.
const URGENT_SECONDS = 5;
const WARNING_SECONDS = 10;

export default function TimerDisplay({ time, play }) {
  const reducedMotion = useReducedMotion();
  const color = time > WARNING_SECONDS ? c.gold : time > URGENT_SECONDS ? '#ff9800' : c.danger;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (time <= URGENT_SECONDS && time > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      play?.('tick');
      if (reducedMotion) return;
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.2, duration: 100, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      ]).start();
    }
    return () => scaleAnim.stopAnimation();
  }, [time, play, scaleAnim, reducedMotion]);

  return (
    <Animated.View style={[timerSt.circle, { borderColor: color, transform: [{ scale: scaleAnim }] }]}>
      <Text style={[timerSt.number, { color }]}>{time}</Text>
      <Text style={timerSt.label}>SEG</Text>
    </Animated.View>
  );
}

const timerSt = StyleSheet.create({
  circle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  number: { fontSize: 30, fontWeight: '900', lineHeight: 34 },
  label: { fontSize: 9, color: '#aaa', letterSpacing: 1 },
});
