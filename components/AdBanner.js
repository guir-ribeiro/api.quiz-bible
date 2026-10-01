import { Platform, View } from 'react-native';
import { isExpoGo } from '../constants/env';
let BannerAd, BannerAdSize, TestIds;
if (!isExpoGo) {
  ({ BannerAd, BannerAdSize, TestIds } = require('react-native-google-mobile-ads'));
}
export default function AdBanner() {
  if (isExpoGo) return null;
  const unitId = __DEV__ ? TestIds.BANNER : Platform.select({
    android: 'ca-app-pub-6614144876074379/1172852187',
    ios: 'ca-app-pub-6614144876074379/8697793761',
  });
  return <View style={{ alignItems: 'center' }}><BannerAd unitId={unitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={{ requestNonPersonalizedAdsOnly: true }} /></View>;
}
