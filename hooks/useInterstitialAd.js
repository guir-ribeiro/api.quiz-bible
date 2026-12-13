import { Platform } from 'react-native';
import { isExpoGo } from '../constants/env';

// No Expo Go o módulo nativo de ads não existe — só importamos a lib
// (e criamos o anúncio) fora dele, pra não quebrar o bundle ao testar rápido.
let InterstitialAd, AdEventType, TestIds, interstitial;
if (!isExpoGo) {
  ({ InterstitialAd, AdEventType, TestIds } = require('react-native-google-mobile-ads'));
}

const AD_UNIT_ID = isExpoGo
  ? null
  : __DEV__
  ? TestIds.INTERSTITIAL
  // Bloco "Duelo Bíblico - novo jogo" (formato Intersticial no AdMob).
  // Não confundir com o bloco de Banner (…/1172852187): o AdMob não entrega
  // anúncio quando o formato pedido difere do formato do bloco.
  : Platform.select({
      android: 'ca-app-pub-6614144876074379/4509461961',
      ios: 'ca-app-pub-6614144876074379/8386716854',
    });

// Uma única instância para o app todo.
if (!isExpoGo) {
  interstitial = InterstitialAd.createForAdRequest(AD_UNIT_ID, {
    requestNonPersonalizedAdsOnly: true,
  });
}

// Quanto esperar por um anúncio ainda carregando antes de seguir sem ele.
const WAIT_FOR_AD_MS = 6000;

let isLoaded = false;
let isLoading = false;
let onFinishCallback = null; // navegação pendente para depois do anúncio
let waitTimer = null;

const log = (...args) => { if (__DEV__) console.log('[anúncio]', ...args); };

// Chamado ao começar a partida, para o anúncio estar pronto no fim dela.
export function preloadInterstitialAd() {
  loadAd();
}

function loadAd() {
  if (isExpoGo || isLoaded || isLoading) return;
  isLoading = true;
  interstitial.load();
}

// Segue para a próxima tela (uma vez só), com ou sem anúncio.
function finish() {
  clearTimeout(waitTimer);
  const cb = onFinishCallback;
  onFinishCallback = null;
  cb?.();
}

if (!isExpoGo) {
  // Listeners globais, registrados uma única vez.
  interstitial.addAdEventListener(AdEventType.LOADED, () => {
    isLoaded = true;
    isLoading = false;
    // Alguém já estava esperando este anúncio: mostra agora.
    if (onFinishCallback) {
      clearTimeout(waitTimer);
      interstitial.show();
    }
  });

  interstitial.addAdEventListener(AdEventType.CLOSED, () => {
    isLoaded = false;
    finish();
    loadAd(); // já prepara o da próxima vez
  });

  interstitial.addAdEventListener(AdEventType.ERROR, (error) => {
    log('erro', error);
    isLoaded = false;
    isLoading = false;
    finish(); // navega mesmo sem anúncio
  });

  loadAd();
}

export function useInterstitialAd() {
  const showAd = (onFinish) => {
    if (isExpoGo) { onFinish?.(); return; }
    onFinishCallback = onFinish;

    if (isLoaded) {
      interstitial.show();
    } else if (isLoading) {
      // O listener de LOADED mostra o anúncio se ele chegar a tempo.
      clearTimeout(waitTimer);
      waitTimer = setTimeout(() => { log('demorou, seguindo sem anúncio'); finish(); }, WAIT_FOR_AD_MS);
    } else {
      loadAd();
      finish();
    }
  };

  return { showAd };
}
