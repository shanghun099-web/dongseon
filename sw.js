/* 동선기록 서비스 워커 — 하는 일은 딱 하나: 폰의 [공유 → 동선기록] 으로 온 캡처·GPX·글자를 받아 두고 앱을 여는 것.
   (화면 파일을 저장해 두지는 않는다 → 앱을 고치면 늘 새 판이 바로 열린다) */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'POST' || !u.pathname.endsWith('/share-target')) return;
  e.respondWith((async () => {
    const fd = await e.request.formData();
    const cache = await caches.open('dongseon-share');
    for (const k of await cache.keys()) await cache.delete(k);      /* 지난번 것은 지운다 */
    const stamp = Date.now();
    let i = 0;
    for (const f of fd.getAll('images')) {
      if (!f || !f.size) continue;
      await cache.put(new URL('./shared/img-' + stamp + '-' + (i++), self.location).href,
        new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Name': encodeURIComponent(f.name || '') } }));
    }
    const text = [fd.get('title'), fd.get('text')].filter(Boolean).join('\n').trim();
    if (text) await cache.put(new URL('./shared/text', self.location).href, new Response(text, { headers: { 'Content-Type': 'text/plain;charset=utf-8' } }));
    return Response.redirect(new URL('./?shared=' + stamp, self.location).href, 303);
  })());
});
