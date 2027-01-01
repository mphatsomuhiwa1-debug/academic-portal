// ============================================================
// Study Hub. — Service Worker
// ============================================================

const CACHE_NAME = 'study-hub-v1';
const OFFLINE_URL = '/offline.html';

// Assets to cache
const urlsToCache = [
 '/',
 '/index.html',
 '/manifest.json',
 '/favicon.svg',
 '/offline.html',
];

// ============================================================
// INSTALL
// ============================================================

self.addEventListener('install', (event) => {
 event.waitUntil(
 caches.open(CACHE_NAME)
 .then((cache) => {
 console.log('[ServiceWorker] Caching app shell');
 return cache.addAll(urlsToCache);
 })
 .then(() => {
 console.log('[ServiceWorker] Skip waiting');
 return self.skipWaiting();
 })
 );
});

// ============================================================
// ACTIVATE
// ============================================================

self.addEventListener('activate', (event) => {
 event.waitUntil(
 caches.keys().then((cacheNames) => {
 return Promise.all(
 cacheNames.map((cacheName) => {
 if (cacheName !== CACHE_NAME) {
 console.log('[ServiceWorker] Deleting old cache:', cacheName);
 return caches.delete(cacheName);
 }
 })
 );
 }).then(() => {
 console.log('[ServiceWorker] Claiming clients');
 return self.clients.claim();
 })
 );
});

// ============================================================
// FETCH — Network First, Cache Fallback
// ============================================================

self.addEventListener('fetch', (event) => {
 // Skip cross-origin requests
 if (!event.request.url.startsWith(self.location.origin)) {
 return;
 }

 // Skip Supabase API calls (they need to be online)
 if (event.request.url.includes('supabase.co')) {
 return;
 }

 event.respondWith(
 fetch(event.request)
 .then((response) => {
 // Clone the response to cache it
 const responseToCache = response.clone();

 // Only cache GET requests that are successful
 if (event.request.method === 'GET' && response.status === 200) {
 caches.open(CACHE_NAME)
 .then((cache) => {
 cache.put(event.request, responseToCache);
 });
 }

 return response;
 })
 .catch(() => {
 // If fetch fails, try cache
 return caches.match(event.request)
 .then((cachedResponse) => {
 if (cachedResponse) {
 return cachedResponse;
 }
 // If not in cache, serve offline page for HTML requests
 if (event.request.headers.get('accept')?.includes('text/html')) {
 return caches.match(OFFLINE_URL);
 }
 return new Response('Offline', {
 status: 503,
 statusText: 'Service Unavailable',
 });
 });
 })
 );
});

// ============================================================
// PUSH NOTIFICATIONS (Optional)
// ============================================================

self.addEventListener('push', (event) => {
 const data = event.data?.json() || {};

 const options = {
 body: data.body || 'Time to study!',
 icon: '/icons/icon-192x192.png',
 badge: '/icons/icon-72x72.png',
 vibrate: [200, 100, 200],
 data: {
 url: data.url || '/',
 },
 actions: [
 {
 action: 'open',
 title: ' Open App',
 },
 {
 action: 'dismiss',
 title: ' Dismiss',
 },
 ],
 };

 event.waitUntil(
 self.registration.showNotification(data.title || ' Study Hub.', options)
 );
});

self.addEventListener('notificationclick', (event) => {
 event.notification.close();

 if (event.action === 'dismiss') {
 return;
 }

 event.waitUntil(
 clients.openWindow(event.notification.data?.url || '/')
 );
});