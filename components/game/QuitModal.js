import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors as c } from '../../constants/theme';

// Confirmação antes de abandonar a partida, para ninguém perder o jogo
// por um toque acidental.
export default function QuitModal({ visible, onContinue, onQuit }) {
  if (!visible) return null;
  return (
    <View style={quitModal.overlay} accessibilityViewIsModal>
      <View style={quitModal.content}>
        <View style={quitModal.iconWrap}>
          <Ionicons name="exit-outline" size={28} color={c.gold} />
        </View>
        <Text style={quitModal.title}>Sair da partida?</Text>
        <Text style={quitModal.message}>Seu progresso desta partida será perdido.</Text>
        <TouchableOpacity accessibilityRole="button" onPress={onQuit} style={quitModal.quitButton}>
          <Text style={quitModal.quitText}>Sair da partida</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={onContinue} style={quitModal.continueButton}>
          <Text style={quitModal.continueText}>Continuar jogando</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const quitModal = StyleSheet.create({
  overlay: { position: 'absolute', zIndex: 20, elevation: 20, top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(3, 9, 18, 0.78)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { width: '100%', maxWidth: 360, padding: 24, borderRadius: 24, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center' },
  iconWrap: { width: 56, height: 56, borderRadius: 18, backgroundColor: '#302B25', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { color: c.text, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  message: { color: c.muted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, marginBottom: 22 },
  quitButton: { width: '100%', minHeight: 48, borderRadius: 14, backgroundColor: c.danger, alignItems: 'center', justifyContent: 'center' },
  quitText: { color: c.background, fontSize: 15, fontWeight: '800' },
  continueButton: { width: '100%', minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  continueText: { color: c.muted, fontSize: 15, fontWeight: '700' },
});
