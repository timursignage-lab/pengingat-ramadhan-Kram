// Service Worker helper untuk notifikasi alarm Sahur & waktu Sholat

const SW_DB_NAME = 'pengingat-ramadan-sw';
const SW_STORE_NAME = 'alarms';

function openAlarmDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(SW_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SW_STORE_NAME)) {
        db.createObjectStore(SW_STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveAlarmsToDb(alarms) {
  try {
    const db = await openAlarmDb();
    const tx = db.transaction(SW_STORE_NAME, 'readwrite');
    const store = tx.objectStore(SW_STORE_NAME);
    store.clear();
    for (const alarm of alarms) {
      store.put(alarm);
    }
    return new Promise((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Abaikan jika IndexedDB tidak tersedia
  }
}

async function getAlarmsFromDb() {
  try {
    const db = await openAlarmDb();
    const tx = db.transaction(SW_STORE_NAME, 'readwrite');
    const store = tx.objectStore(SW_STORE_NAME);
    const req = store.getAll();
    return new Promise((resolve) => {
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function markAlarmFired(id) {
  try {
    const db = await openAlarmDb();
    const tx = db.transaction(SW_STORE_NAME, 'readwrite');
    const store = tx.objectStore(SW_STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => {
      if (req.result) {
        req.result.fired = true;
        store.put(req.result);
      }
    };
  } catch {
    // Abaikan
  }
}

async function checkDueAlarms() {
  const alarms = await getAlarmsFromDb();
  const now = Date.now();
  for (const alarm of alarms) {
    if (!alarm.fired && now >= alarm.triggerAt && now - alarm.triggerAt <= 15 * 60 * 1000) {
      await markAlarmFired(alarm.id);
      await self.registration.showNotification(alarm.title, {
        body: alarm.body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: alarm.id,
        renotify: true,
        requireInteraction: true,
        vibrate: [600, 200, 600, 200, 600],
        data: { url: '/', alarmId: alarm.id },
        actions: [
          { action: 'open', title: 'Buka Aplikasi' },
          { action: 'dismiss', title: 'Tutup' },
        ],
      });
    }
  }
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || !data.type) return;

  if (data.type === 'SHOW_ALARM_NOTIFICATION') {
    const { title, body, tag } = data.payload || {};
    event.waitUntil(
      self.registration.showNotification(title || 'Pengingat Ramadan', {
        body: body || 'Waktunya beribadah.',
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: tag || 'ramadan-alarm',
        renotify: true,
        requireInteraction: true,
        vibrate: [600, 200, 600, 200, 600],
        data: { url: '/' },
        actions: [
          { action: 'open', title: 'Buka Aplikasi' },
          { action: 'dismiss', title: 'Tutup' },
        ],
      })
    );
  }

  if (data.type === 'SYNC_ALARMS') {
    const alarms = Array.isArray(data.payload) ? data.payload : [];
    event.waitUntil(saveAlarmsToDb(alarms));
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'ramadan-alarm-check') {
    event.waitUntil(checkDueAlarms());
  }
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Pengingat Ramadan',
    body: 'Waktunya sahur atau sholat.',
  };
  try {
    if (event.data) {
      payload = { ...payload, ...event.data.json() };
    }
  } catch {
    // Gunakan fallback payload
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag || 'ramadan-push',
      renotify: true,
      requireInteraction: true,
      vibrate: [600, 200, 600, 200, 600],
      data: { url: '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
      return undefined;
    })
  );
});
