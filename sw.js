/* Kalori Takip servis çalışanı: uygulama kabuğunu önbelleğe alır, çevrimdışı açılmayı sağlar.
   Dosyaları güncellediğinde aşağıdaki sürüm adını değiştir (v1 -> v2), eski önbellek silinir. */
var CACHE = 'kalori-takip-v3';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/man.jpg', 'icons/woman.jpg'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // Gemini, Puter vb. dış istekler önbelleğe alınmaz

  if (req.mode === 'navigate') {                              // sayfa: önce ağ (güncellemeler gelsin), olmazsa önbellek
    e.respondWith(
      fetch(req).then(function(res){
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put('index.html', copy); }); }
        return res;
      }).catch(function(){ return caches.match('index.html'); })
    );
    return;
  }
  e.respondWith(                                              // diğer dosyalar: önce önbellek
    caches.match(req).then(function(hit){
      return hit || fetch(req).then(function(res){
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req, copy); }); }
        return res;
      });
    })
  );
});
