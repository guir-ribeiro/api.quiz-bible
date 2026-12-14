import { useEffect } from 'react';
import { Platform } from 'react-native';
import { isExpoGo } from '../constants/env';
import { getVerseOfTheDay } from '../constants/verses';
import { loadProgress, getDisplayStreak, hasPlayedToday } from '../constants/progress';
import { getDayKey } from '../constants/dailyChallenge';

// ⚠️ Notificações locais NÃO funcionam no Expo Go (iOS) desde o SDK 53.
// Só importamos a lib fora do Expo Go pra não quebrar o bundle ao testar.
let Notifications;
if (!isExpoGo) {
  Notifications = require('expo-notifications');
}

const VERSE_HOUR = 8;     // versículo da manhã
const REMINDER_HOUR = 20; // lembrete da sequência, à noite
const DAYS_AHEAD = 14;    // agenda 2 semanas por vez; renova a cada abertura

function atHour(base, daysFromNow, hour) {
  const d = new Date(base);
  d.setDate(base.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d;
}

/**
 * Recria toda a fila de notificações:
 *  • 8h  — versículo do dia (valor por si só, mesmo sem abrir o app)
 *  • 20h — lembrete para não perder a sequência (só se ainda não jogou)
 *
 * O sistema só dispara o que foi agendado com antecedência e cada dia tem
 * conteúdo diferente, então reconstruímos a fila inteira a cada chamada.
 * Idempotente: pode ser chamada quantas vezes for preciso.
 */
export async function scheduleAllNotifications() {
  if (isExpoGo) return;

  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('duelo-biblico', {
        name: 'Duelo Bíblico',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    const progress = await loadProgress();
    const playedToday = hasPlayedToday(progress, getDayKey());
    const streak = getDisplayStreak(progress);

    const now = new Date();
    const channel = Platform.OS === 'android' ? { channelId: 'duelo-biblico' } : {};

    for (let i = 0; i < DAYS_AHEAD; i++) {
      // ── Versículo da manhã ──
      const verseAt = atHour(now, i, VERSE_HOUR);
      if (verseAt > now) {
        const verse = getVerseOfTheDay(verseAt);
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `📖 ${verse.ref}`,
            body: verse.text,
            data: { url: `/verse?date=${getDayKey(verseAt)}` },
            ...channel,
          },
          trigger: { type: 'date', date: verseAt },
        });
      }

      // ── Lembrete da sequência ──
      // Pula o de hoje se a pessoa já jogou: cobrar quem já jogou
      // é o jeito mais rápido de a pessoa desligar as notificações.
      if (i === 0 && playedToday) continue;

      const remindAt = atHour(now, i, REMINDER_HOUR);
      if (remindAt <= now) continue;

      // Só o lembrete de hoje conhece a sequência atual; nos dias seguintes
      // ela pode ter mudado, então o texto fica genérico e acolhedor.
      const body =
        i === 0 && streak > 0
          ? `Você está há ${streak} ${streak === 1 ? 'dia' : 'dias'} seguidos. Jogue uma partida hoje para não perder!`
          : 'O desafio de hoje ainda está esperando por você.';

      await Notifications.scheduleNotificationAsync({
        content: { title: '🔥 Não perca sua sequência!', body, ...channel },
        trigger: { type: 'date', date: remindAt },
      });
    }
  } catch (e) {
    // Notificação é um extra — nunca deve derrubar o app.
    console.log('Não foi possível agendar as notificações:', e);
  }
}

/** Agenda as notificações quando o app abre. */
export function useDailyVerseNotification() {
  useEffect(() => {
    if (isExpoGo) return;

    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });

    scheduleAllNotifications();
  }, []);
}
