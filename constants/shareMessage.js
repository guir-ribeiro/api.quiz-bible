import { Platform, Share } from 'react-native';

/**
 * Abre o compartilhamento do sistema com um texto.
 * Devolve 'shared', 'copied' (navegador sem compartilhamento: o texto foi
 * para a área de transferência) ou 'failed'.
 */
export async function shareMessage(message) {
  const canUseWebShare = Platform.OS !== 'web' || typeof navigator?.share === 'function';
  if (canUseWebShare) {
    try {
      await Share.share({ message });
      return 'shared';
    } catch (error) {
      // Fechar a janela de compartilhamento na web também cai aqui.
      if (error?.name === 'AbortError') return 'shared';
      if (Platform.OS !== 'web') return 'failed';
    }
  }
  try {
    await navigator.clipboard.writeText(message);
    return 'copied';
  } catch {
    return 'failed';
  }
}
