/* VocabGo Shadowing service worker (works under any sub-path, e.g. GitHub Pages /<repo>/).
   app shell + data: network-first, cache fallback · daily news: always network (no HTTP cache), cache only for offline
   images: cache-first · audio: recently played files cached whole (LRU), Range requests served from cache */
const V = 'v7', SHELL = 'vg2-shell-' + V, MEDIA = 'vg2-media-' + V, AUDIO = 'vg2-audio-' + V, AUDIO_MAX = 40;
const SHELL_FILES = ['./', 'index.html', 'app.css', 'onboard.css', 'app.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => ![SHELL, MEDIA, AUDIO].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const filling = new Set();
async function fillAudio(url) {
  if (filling.has(url)) return; filling.add(url);
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (r.ok && r.status === 200) { const c = await caches.open(AUDIO); await c.put(url, r); const ks = await c.keys(); for (let i = 0; i < ks.length - AUDIO_MAX; i++) await c.delete(ks[i]); }
  } catch (e) { } finally { filling.delete(url); }
}
async function rangeFrom(resp, range) {
  const buf = await resp.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range || '') || [];
  let a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : size - 1;
  if (!m[1] && m[2]) { a = Math.max(0, size - +m[2]); b = size - 1; }
  b = Math.min(b, size - 1);
  if (a >= size || a > b) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': resp.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(caches.open(MEDIA).then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })));
    return;
  }
  if (/\/audio\/[^/]+\.mp3$/.test(url.pathname)) {
    const key = url.origin + url.pathname;
    e.respondWith((async () => {
      const hit = await caches.open(AUDIO).then(c => c.match(key)).catch(() => null);
      if (hit) return req.headers.has('range') ? rangeFrom(hit, req.headers.get('range')) : hit;
      e.waitUntil(fillAudio(key));
      return fetch(req);
    })());
    return;
  }
  if (req.headers.has('range')) return;
  if (/\/img\//.test(url.pathname) || /\/data\/img-bundle-\d+\.json$/.test(url.pathname)) {
    e.respondWith(caches.open(MEDIA).then(async c => { const hit = await c.match(req); if (hit) return hit; const r = await fetch(req); if (r.ok && r.status === 200) c.put(req, r.clone()); return r; }));
    return;
  }
  const fresh = /\/data\/news\//.test(url.pathname);
  e.respondWith(fetch(fresh ? new Request(req, { cache: 'no-store' }) : req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(SHELL).then(c => c.put(req, cp)); } return r; })
    .catch(() => caches.match(req).then(h => h || (req.mode === 'navigate' ? caches.match('index.html') : new Response('', { status: 504 })))));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./#/today'))); });
