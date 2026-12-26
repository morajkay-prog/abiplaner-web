// Offline-Betrieb: Die App liegt im Zwischenspeicher. Mit Internet wird zuerst nach einer neuen Fassung geschaut.
// Deine Eingaben liegen nicht hier, sondern im Speicher der App (localStorage), und bleiben bei Updates erhalten.
const CACHE = "abiplaner-8183f02115";
const FILES = ["./", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", ev => ev.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache:"reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", ev => ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("abiplaner-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function page(){
  const c = await caches.open(CACHE), old = await c.match("./");
  const fresh = fetch("./", {cache:"no-cache"}).then(r => { if(!r.ok || r.redirected) throw new Error("nicht erreichbar"); c.put("./", r.clone()); return r; });
  if(!old) return fresh;
  // Langsames Netz: nach 2,5 Sekunden mit der gespeicherten Fassung starten
  return Promise.race([fresh.catch(() => old), new Promise(r => setTimeout(() => r(old), 2500))]);
}
self.addEventListener("fetch", ev => {
  const u = new URL(ev.request.url); if(ev.request.method !== "GET" || !u.href.startsWith(self.registration.scope)) return;
  if(ev.request.mode === "navigate") ev.respondWith(page());
  else ev.respondWith(caches.match(ev.request).then(r => r || fetch(ev.request)));
});
