/* Sambandscentral: sparar en kopia av sidan så att den går att öppna även utan nät.
   Rör bara sina egna kopior, eftersom andra verktyg kan ligga på samma adress.
   Sidan hämtas alltid från nätet först, så en ny version syns direkt när den är publicerad. */
const LAGER = 'sambandscentral-2';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(LAGER).then(c => c.addAll(['./', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png', 'ikon-maskerbar.png', 'apple-touch-icon.png'])).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('sambandscentral-') && n !== LAGER).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || r.url.endsWith('/version.txt')) return; // väder och VMA hanteras av sidan själv
  const nyckel = r.mode === 'navigate' ? './' : r;
  e.respondWith(fetch(r).then(svar => { if (svar.ok) { const kopia = svar.clone(); caches.open(LAGER).then(c => c.put(nyckel, kopia)); } return svar; })
    .catch(() => caches.open(LAGER).then(c => c.match(nyckel).then(m => m || c.match('./'))).then(m => m || Response.error())));
});
