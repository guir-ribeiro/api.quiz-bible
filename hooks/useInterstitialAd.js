import { useEffect, useRef, useState } from 'react';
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

// ✅ Singleton global — uma única instância para todo o app
if (!isExpoGo) {
  interstitial = InterstitialAd.createForAdRequest(AD_UNIT_ID, {
    requestNonPersonalizedAdsOnly: true,
  });
}

let isLoaded = false;
let isLoading = false;
let onFinishCallback = null; // ← callback global

function loadAd() {
  if (isExpoGo || (isLoaded || isLoading)) return;
  console.log('🔄 Carregando anúncio...');
  isLoading = true;
  interstitial.load();
}

if (!isExpoGo) {
  // Listeners globais (registrados uma única vez)
  interstitial.addAdEventListener(AdEventType.LOADED, () => {
    console.log('✅ Anúncio carregado!');
    isLoaded = true;
    isLoading = false;
  });

  interstitial.addAdEventListener(AdEventType.CLOSED, () => {
    console.log('🔒 Anúncio fechado');
    isLoaded = false;
    isLoading = false;

    const cb = onFinishCallback;
    onFinishCallback = null;
    cb?.(); // ← executa navegação após fechar

    loadAd(); // já carrega para próxima vez
  });

  interstitial.addAdEventListener(AdEventType.ERROR, (e) => {
    console.log('❌ Erro no anúncio:', e);
    isLoaded = false;
    isLoading = false;

    const cb = onFinishCallback;
    onFinishCallback = null;
    cb?.(); // ← navega mesmo sem anúncio
  });

  // Carrega imediatamente
  loadAd();
}

export function useInterstitialAd() {
  const timeoutRef = useRef(null);

  const showAd = (onFinish) => {
    console.log('🎯 showAd chamado, loaded:', isLoaded);

    if (isLoaded) {
      // ✅ Pronto! Exibe imediatamente
      onFinishCallback = onFinish;
      interstitial.show();
    } else if (isLoading) {
      // ⏳ Ainda carregando — aguarda até 6s
      console.log('⏳ Aguardando carregamento...');
      onFinishCallback = onFinish;

      timeoutRef.current = setTimeout(() => {
        if (onFinishCallback) {
          console.log('⏰ Timeout! Indo sem anúncio.');
          const cb = onFinishCallback;
          onFinishCallback = null;
          cb?.();
        }
      }, 6000);

      // Quando carregar dentro do timeout, exibe
      const unsub = interstitial.addAdEventListener(AdEventType.LOADED, () => {
        unsub();
        clearTimeout(timeoutRef.current);
        if (onFinishCallback) {
          interstitial.show();
        }
      });
    } else {
      // ❌ Não carregou e nem está carregando — vai direto
      console.log('⚠️ Anúncio não disponível, navegando direto.');
      loadAd();
      onFinish?.();
    }
  };

  return { showAd, loaded: isLoaded };
}
