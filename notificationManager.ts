export interface ScheduledAlarmPayload {
  id: string;
  title: string;
  body: string;
  triggerAt: number;
  fired: boolean;
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestAlarmNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    if (result === 'granted') {
      await registerPeriodicAlarmCheck();
    }
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function registerPeriodicAlarmCheck(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
  try {
    const registration = await navigator.serviceWorker.ready;
    const periodicSync = (
      registration as ServiceWorkerRegistration & {
        periodicSync?: {
          register: (tag: string, options: { minInterval: number }) => Promise<void>;
        };
      }
    ).periodicSync;

    if (periodicSync) {
      await periodicSync.register('ramadan-alarm-check', {
        minInterval: 15 * 60 * 1000,
      });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function syncAlarmsToServiceWorker(alarms: ScheduledAlarmPayload[]): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    const worker = navigator.serviceWorker.controller || registration.active;
    if (worker) {
      worker.postMessage({
        type: 'SYNC_ALARMS',
        payload: alarms,
      });
    }
  } catch {
    // Abaikan jika SW belum siap
  }
}

export async function triggerSystemNotification(
  title: string,
  body: string,
  tag: string
): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      const worker = navigator.serviceWorker.controller || registration.active;
      if (worker) {
        worker.postMessage({
          type: 'SHOW_ALARM_NOTIFICATION',
          payload: { title, body, tag },
        });
        return true;
      }
      await registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag,
        requireInteraction: true,
      });
      return true;
    }

    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}
