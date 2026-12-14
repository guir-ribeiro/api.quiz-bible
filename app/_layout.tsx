import { colors } from '../constants/theme';
// // app/_layout.js  (mesmo de antes)
// app/_layout.js
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { isExpoGo } from '../constants/env';
import { useUpdatePrompt } from '../hooks/useUpdatePrompt';

export default function RootLayout() {
  const router = useRouter();
  useUpdatePrompt();

  useEffect(() => {
    if (isExpoGo || Platform.OS === 'web') return undefined;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Notifications = require('expo-notifications');
    const openFromNotification = (response: any) => {
      const url = response?.notification?.request?.content?.data?.url;
      if (typeof url === 'string' && url.startsWith('/')) router.push(url as any);
    };
    const subscription = Notifications.addNotificationResponseReceivedListener(openFromNotification);
    Notifications.getLastNotificationResponseAsync().then(openFromNotification).catch(() => {});
    return () => subscription.remove();
  }, [router]);

  return (
    <>
      <StatusBar style="light" />
      
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTitleStyle: {
            fontWeight: '700',
            color: colors.gold,
          },
          headerTintColor: colors.gold,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {/* Tela Inicial: Sem header */}
        <Stack.Screen name="index" options={{ headerShown: false }} />
        
        {/* Tela de Configuração: Com header */}
        <Stack.Screen 
          name="setup" 
          options={{ 
            title: 'Novo duelo',
            headerTitleAlign: 'center' 
          }} 
        />
        
        {/* Tela de Jogo: Sem header (para o timer e placar brilharem) */}
        <Stack.Screen name="game" options={{ headerShown: false }} />

        <Stack.Screen name="verse" options={{ headerShown: false }} />
        <Stack.Screen name="privacy" options={{ headerShown: false }} />
        <Stack.Screen name="support" options={{ headerShown: false }} />
        <Stack.Screen name="baixar" options={{ headerShown: false, title: 'Baixar o Duelo Bíblico' }} />
        <Stack.Screen name="desafio" options={{ headerShown: false, title: 'Desafio do Duelo Bíblico' }} />
        
        {/* Tela de Resultado: Removi o header aqui para o seu anúncio/fluxo */}
        <Stack.Screen 
          name="result" 
          options={{ 
            headerShown: false // Isso remove a barra "Configurar Desafio" lá de cima
          }} 
        />
      </Stack>
    </>
  );
}
