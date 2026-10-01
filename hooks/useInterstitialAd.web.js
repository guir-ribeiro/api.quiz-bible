export function useInterstitialAd() {
  return { showAd: (onFinish) => onFinish?.(), loaded: false };
}
