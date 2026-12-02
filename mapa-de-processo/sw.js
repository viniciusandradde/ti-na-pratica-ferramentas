/* Service worker do Mapa de Processo: guarda o app para abrir sem internet.
   Ao mudar qualquer arquivo do app, suba a VERSAO para os aparelhos baixarem a nova. */
const VERSAO = "mapa-v1.3.1";
const ARQUIVOS = [
  "./", "./index.html", "./styles.css", "./app.js", "./manifest.webmanifest",
  "./assets/logo-ti-na-pratica.png",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png",
  "./vendor/bpmn-js-18.33.0/bpmn-modeler.production.min.js", "./vendor/bpmn-js-18.33.0/assets/diagram-js.css",
  "./vendor/bpmn-js-18.33.0/assets/bpmn-js.css", "./vendor/bpmn-js-18.33.0/assets/bpmn-font/css/bpmn.css",
  "./vendor/bpmn-js-18.33.0/assets/bpmn-font/font/bpmn.woff2?44822120", "./vendor/bpmn-js-18.33.0/assets/bpmn-font/font/bpmn.woff?44822120"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "atualizar") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(
    caches.match(req).then((guardado) => {
      const rede = fetch(req).then((resp) => {
        if (resp && resp.ok) { const copia = resp.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
        return resp;
      }).catch(() => guardado);
      return guardado || rede;
    })
  );
});
