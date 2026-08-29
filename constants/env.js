import Constants from 'expo-constants';

// true quando o app está rodando dentro do app "Expo Go" (sem módulos nativos
// customizados, como o AdMob). Nesse caso os anúncios são desligados em vez de
// quebrar o bundle — útil pra testar rápido sem precisar de um dev client/build nativo.
export const isExpoGo =
  Constants.appOwnership === 'expo' || Constants.executionEnvironment === 'storeClient';
