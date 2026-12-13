export function preloadInterstitialAd() {}

export function useInterstitialAd() {
  return { showAd: (onFinish) => onFinish?.() };
}
