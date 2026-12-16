const key = 'halkent-ui-1404-v1';
const home = self.registration.scope;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(key).then(cache => cache.add(new Request(home, {cache:'reload'}))));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  url.search = '';
  if (event.request.method !== 'GET' || (url.href !== home && url.href !== home+'index.html')) return;
  event.respondWith(caches.open(key).then(async cache => {
    try {
      const response = await fetch(event.request);
      if (response.ok && !response.redirected) {
        await cache.put(home, response.clone());
        return response;
      }
      return (await cache.match(home)) || response;
    } catch (error) {
      const saved = await cache.match(home);
      if (saved) return saved;
      throw error;
    }
  }));
});
