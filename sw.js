const CACHE_NAME = 'nha-vui-2050-v14';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './og-preview.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  // Tuyệt đối không cache API Supabase để luôn lấy dữ liệu mới nhất đa thiết bị
  if (event.request.url.includes('supabase.co')) return;
  event.respondWith(
    fetch(event.request)
      .then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('message', event => {
  const msg = event.data || {};
  if (msg.type === 'SET_BADGE') {
    const count = Number(msg.count || 0);
    if ('setAppBadge' in self.navigator) {
      if (count > 0) self.navigator.setAppBadge(count).catch(() => {});
      else self.navigator.clearAppBadge().catch(() => {});
    }
  } else if (msg.type === 'SHOW_NOTIF') {
    const count = Number(msg.badgeCount || 1);
    const tasks = [
      self.registration.showNotification(msg.title || 'Nhà Vui 2050', {
        body: msg.body || 'Có cập nhật mới trong gia đình!',
        icon: './icon-192.png',
        badge: './icon-192.png',
        tag: 'nha-vui-2050-update',
        renotify: true
      })
    ];
    if ('setAppBadge' in self.navigator) {
      tasks.push(count > 0 ? self.navigator.setAppBadge(count).catch(() => {}) : self.navigator.clearAppBadge().catch(() => {}));
    }
    event.waitUntil(Promise.all(tasks));
  } else if (msg.type === 'CLEAR_NOTIFS') {
    event.waitUntil(
      self.registration.getNotifications().then(list => {
        list.forEach(n => n.close());
        if ('clearAppBadge' in self.navigator) return self.navigator.clearAppBadge().catch(() => {});
      })
    );
  }
});

self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : { title: 'Nhà Vui 2050', body: 'Có cập nhật hoặc nhiệm vụ mới!' };
  const count = data.badgeCount || 1;
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title || 'Nhà Vui 2050', {
        body: data.body || '',
        icon: './icon-192.png',
        badge: './icon-192.png',
        tag: 'nha-vui-2050-update',
        renotify: true
      }),
      ('setAppBadge' in self.navigator) ? self.navigator.setAppBadge(count).catch(() => {}) : Promise.resolve()
    ])
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      if (list.length > 0) return list[0].focus();
      return self.clients.openWindow('./index.html');
    })
  );
});
