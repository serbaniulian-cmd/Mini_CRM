self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data.json(); } catch (x) { d = {title: "Mini-CRM", body: e.data ? e.data.text() : ""}; }
  e.waitUntil(self.registration.showNotification(d.title || "Mini-CRM", {
    body: d.body || "", icon: "icon-192.png", badge: "icon-192.png",
    tag: d.tag || undefined, renotify: !!d.tag, data: {url: d.url || "./"}
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(cs => {
    for (const c of cs) { if ("focus" in c) { c.postMessage({hash: new URL(url).hash}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});

/* Deschidere fără internet: întâi rețeaua, apoi copia salvată */
const CACHE = "crm-v1", FIRE = "https://www.gstatic.com/firebasejs/10.12.2/";
const ASSETS = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "/hub/hub-auth.js"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => {}))))));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("crm-") && k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || !(u.origin === location.origin || r.url.startsWith(FIRE))) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.open(CACHE).then(c => c.match(r, { ignoreSearch: true })
    .then(m => m || (r.mode === "navigate" ? c.match("index.html") : Response.error())))));
});
