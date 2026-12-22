/* Life Edit Service Worker — PWA Web Push handler (no stale HTML caching) */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('push', (event) => {
  const payload = event.data ? event.data.json() : { title: 'Life Edit', body: 'Gentle reminder.' };
  event.waitUntil(
    self.registration.showNotification(payload.title || 'Life Edit', {
      body: payload.body || '',
      icon: '/icon.svg',
      badge: '/icon.svg',
      data: { url: payload.actionUrl || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});
