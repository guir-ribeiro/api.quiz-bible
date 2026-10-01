import { useEffect, useRef, useCallback } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

// Os arquivos vivem em assets/sounds/. Para acrescentar um som novo,
// basta soltar o arquivo lá e adicionar uma linha aqui.
const FILES = {
  correct: require('../assets/sounds/correct.mp3'),
  wrong: require('../assets/sounds/wrong.mp3'),
  boo: require('../assets/sounds/boo.mp3'),
  tick: require('../assets/sounds/tick.mp3'),
};

// Volume por som: o tique se repete a cada segundo, então precisa ser
// bem discreto; a vaia é longa e não deve assustar.
const VOLUMES = {
  correct: 0.7,
  wrong: 0.6,
  boo: 0.5,
  tick: 0.25,
};

/**
 * Toca os efeitos sonoros do jogo.
 *
 * Cria um player por som (barato e reutilizável) e devolve `play(nome)`.
 * Áudio é enfeite: qualquer falha é silenciada para nunca derrubar a partida.
 */
export function useSounds() {
  const playersRef = useRef(null);

  useEffect(() => {
    let alive = true;

    // `mixWithOthers` é o modo recomendado para efeitos curtos: não interrompe
    // a música que a pessoa já estiver ouvindo. `playsInSilentMode` evita que
    // o jogo fique mudo sem explicação com o interruptor lateral do iPhone.
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
    }).catch(() => {});

    const players = {};
    for (const [name, mod] of Object.entries(FILES)) {
      try {
        const p = createAudioPlayer(mod);
        p.volume = VOLUMES[name] ?? 0.6;
        players[name] = p;
      } catch {
        // Som indisponível — o jogo segue sem ele.
      }
    }
    if (alive) playersRef.current = players;

    return () => {
      alive = false;
      for (const p of Object.values(players)) {
        try { p.remove(); } catch {}
      }
      playersRef.current = null;
    };
  }, []);

  const play = useCallback((name) => {
    const p = playersRef.current?.[name];
    if (!p) return;
    // `seekTo` é assíncrono: rebobina primeiro (para poder tocar de novo antes
    // de terminar) e só então dispara, sem depender da ordem de execução.
    Promise.resolve()
      .then(() => p.seekTo(0))
      .catch(() => {})
      .finally(() => { try { p.play(); } catch {} });
  }, []);

  return { play };
}
