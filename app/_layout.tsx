// // app/_layout.js  (mesmo de antes)
// app/_layout.js
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#001a33',
          },
          headerTitleStyle: {
            fontWeight: '900',
            color: '#ffd700',
            textTransform: 'uppercase',
          },
          headerTintColor: '#ffd700',
          headerShadowVisible: false,
        }}
      >
        {/* Tela Inicial: Sem header */}
        <Stack.Screen name="index" options={{ headerShown: false }} />
        
        {/* Tela de Configuração: Com header */}
        <Stack.Screen 
          name="setup" 
          options={{ 
            title: 'Configurar Desafio',
            headerTitleAlign: 'center' 
          }} 
        />
        
        {/* Tela de Jogo: Sem header (para o timer e placar brilharem) */}
        <Stack.Screen name="game" options={{ headerShown: false }} />
        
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