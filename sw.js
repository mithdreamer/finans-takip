// İnternetsiz açılış: önce ağdan güncel dosya, olmazsa son kopya. Kullanıcı verisi buradan geçmez.
const AD = "finans-takip-v2";
const DOSYALAR = ["./", "index.html", "stil.css", "veri.js", "uygulama.js", "uygulama.webmanifest", "simge-192.png", "simge-512.png", "simge-apple.png"];
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(AD).then((c) => c.addAll(DOSYALAR.map((d) => new Request(d, { cache: "reload" })))));
});
self.addEventListener("activate", (e) => {
  // Aynı adresteki başka sitelerin önbelleğine dokunma.
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((a) => a.startsWith("finans-takip-") && a !== AD).map((a) => caches.delete(a)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(AD);
    try {
      const y = await fetch(e.request, { cache: "no-cache" });
      if (y.ok) await c.put(e.request, y.clone());
      return y;
    } catch (h) {
      return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" && (await c.match("index.html"))) || Response.error();
    }
  })());
});
