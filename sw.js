/* حاسبة المستخلص — service worker: تفتح أوفلاين وتجيب أي تحديث أول ما النت يبقى موجود */
const CACHE = 'hasba-2026-12-22b';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      /* بنمسح كاشات الحاسبة بس — كاش مصاريفي على نفس الدومين مش بتاعنا */
      .then(keys => Promise.all(keys.filter(k => k.indexOf('hasba-') === 0 && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* صفحة التطبيق هي بس /hasba/ أو /hasba/index.html — أي حاجة تانية مش بنخزنها مكانها */
function isShellPage(u) {
  return u.pathname === '/hasba/' || u.pathname === '/hasba/index.html';
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'reload' })
        .then(res => {
          let finalUrl;
          try { finalUrl = new URL(res.url || req.url); } catch (_) { finalUrl = url; }
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          /* بنكتب في الكاش بس لو الرد ده فعلًا صفحة الحاسبة نفسها */
          if (res.ok && res.type === 'basic' && ct.indexOf('text/html') === 0 && isShellPage(finalUrl)) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => { });
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => { });
      }
      return res;
    }))
  );
});
