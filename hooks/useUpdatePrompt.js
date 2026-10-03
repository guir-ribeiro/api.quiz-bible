import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useEffect } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { getPendingUpdate, STORE_URLS, VERSION_URL } from '../constants/appUpdate';

const DISMISSED_KEY = 'updatePromptDismissedVersion';

export function useUpdatePrompt() {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(VERSION_URL, { cache: 'no-store' });
        if (!res.ok) return;
        const manifest = await res.json();
        const dismissed = await AsyncStorage.getItem(DISMISSED_KEY);
        const latest = getPendingUpdate(manifest, Platform.OS, Constants.expoConfig?.version, dismissed);
        if (!latest || cancelled) return;
        const remember = () => AsyncStorage.setItem(DISMISSED_KEY, latest).catch(() => {});
        Alert.alert(
          'Nova versão disponível',
          `A versão ${latest} do Duelo Bíblico já está na loja, com novidades e melhorias. Quer atualizar agora?`,
          [
            { text: 'Agora não', style: 'cancel', onPress: remember },
            { text: 'Atualizar', onPress: () => { remember(); Linking.openURL(STORE_URLS[Platform.OS]); } },
          ],
        );
      } catch {
        // Offline or manifest unavailable: just skip the prompt.
      }
    })();
    return () => { cancelled = true; };
  }, []);
}
