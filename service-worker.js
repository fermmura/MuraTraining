const CACHE = "meu-treino-v100";
const CORE_FILES = [
  "./index.html",
  "./app.js",
  "./ex-lib.js",
  "./firebase-config.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", (event) => {
  // `cache: "reload"` busca na rede, e não no cache HTTP do navegador. O GitHub
  // Pages responde com max-age=600: sem isso, uma versão nova do cache podia
  // nascer com o app.js antigo dentro e prendê-lo até a próxima versão.
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(CORE_FILES.map((f) => new Request(f, { cache: "reload" })))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== "ex-lib").map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// app-shell offline: serve do cache os arquivos do próprio app.
// os dados dos treinos (Firestore) são cacheados separadamente pelo
// próprio SDK do Firebase, então não precisam passar por aqui.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return; // deixa passar chamadas ao Firebase/Google Fonts

  // imagens da biblioteca: cache próprio, que não é apagado a cada versão
  if (url.pathname.includes("/ex-lib/") && url.pathname.endsWith(".webp")) {
    event.respondWith(caches.open("ex-lib").then((c) => c.match(event.request).then((hit) =>
      hit || fetch(event.request).then((res) => { if (res.ok) c.put(event.request, res.clone()); return res; }))));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request)
          .then((res) => {
            const clone = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, clone));
            return res;
          })
          .catch(() => cached)
      );
    })
  );
});
