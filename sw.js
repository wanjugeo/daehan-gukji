/* 대한국지전기 서비스 워커
 * - 빌드 때 tools/gen-sw.mjs가 버전 문자열과 미리 저장 목록을 채워 넣습니다.
 * - 앱 뼈대(HTML/JS/CSS/글꼴/아이콘)는 미리 저장하고, 몬스터 그림은 처음 불러올 때 저장합니다.
 * - 배경음악(mp3)은 Range 요청 문제 때문에 서비스 워커가 건드리지 않습니다(오프라인에서는 BGM 없음).
 */
const VERSION = '20261213125706';
const CACHE = `daehan-gukji-mobile-${VERSION}`;
const PRECACHE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png' , './assets/Galmuri11-Bold-QdFGsJ3v.woff2', './assets/Galmuri11-DfQIlyDK.woff2', './assets/index-BUBxQ5vh.js', './assets/index-CpWQRMwu.css'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('daehan-gukji-mobile-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\.(mp3|ogg|wav|m4a)$/i.test(url.pathname) || req.headers.has('range')) return; // 오디오는 브라우저에 맡김
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/');
  if (isPage) {
    // 페이지는 네트워크 우선(새 버전 확인), 오프라인이면 저장본
    e.respondWith(
      fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./'))),
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
