// Brug naar de iPhone-functies via Capacitor. In de browser doet dit bestand niets.
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { StatusBar, Style } from '@capacitor/status-bar';

export const isNative = Capacitor.isNativePlatform();

// Lichte tekst in de statusbalk, passend bij het zwarte thema
if (isNative) StatusBar.setStyle({ style: Style.Dark }).catch(() => {});

const toPerm = d => (d === 'granted' ? 'granted' : d === 'denied' ? 'denied' : 'default');
export async function nativePermission() { return toPerm((await LocalNotifications.checkPermissions()).display); }
export async function askNativePermission() { return toPerm((await LocalNotifications.requestPermissions()).display); }

// Stabiel numeriek id (iOS/Android willen een 32-bit getal)
const numId = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return (Math.abs(h) % 2147483646) + 1; };

// Plant alle herinneringen opnieuw in. Ze komen ook binnen als de app dicht is.
// iOS bewaart maximaal 64 geplande meldingen, dus we plannen de eerstvolgende 60.
export async function syncNativeReminders(events, offsets, fmtTime) {
  if (!isNative) return 0;
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
  }
  if (!offsets.length) return 0;
  const now = Date.now(), list = [];
  events.forEach(e => {
    if (e.allDay) return;
    offsets.forEach(([key, label, ms]) => {
      const at = +e.start - ms;
      if (at > now + 5000) list.push({
        id: numId(e.id + '|' + key + '|' + +e.start),
        title: e.title,
        body: 'Over ' + label + ' · ' + fmtTime(e.start) + (e.location ? ' · ' + e.location : ''),
        schedule: { at: new Date(at), allowWhileIdle: true },
        extra: { eventId: e.id }
      });
    });
  });
  list.sort((a, b) => a.schedule.at - b.schedule.at);
  const batch = list.slice(0, 60);
  if (batch.length) await LocalNotifications.schedule({ notifications: batch });
  return batch.length;
}
