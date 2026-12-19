const CACHE_NAME = "lova-offline-shell-v20";
const CORE_SHELL = [
  "./",
  "./index.html",
  "./specialties.html",
  "./projects.html",
  "./create.html",
  "./workspace.html",
  "./workspace.css",
  "./workspace-studio.css",
  "./workspace-layout.mjs",
  "./lova-interface-system.css",
  "./design-system.css",
  "./hybrid-professional-v2.css",
  "./brand-refresh.css",
  "./site-redesign.css",
  "./account-create-redesign.css",
  "./owner-redesign.css",
  "./workspace.js",
  "./cloud-projects.mjs",
  "./media-client.mjs",
  "./account.html",
  "./owner.html",
  "./owner.js",
  "./owner-workspace.js",
  "./owner-preview-guard.js",
  "./audit.html",
  "./audit.js",
  "./backup-utils.mjs",
  "./styles.css",
  "./create.css",
  "./storage.js",
  "./app.js",
  "./create.js",
  "./embedded-assistant.mjs",
  "./embedded-assistant.css",
  "./workspace-assistant.mjs",
  "./specialty-tools.js",
  "./environment-energy-engine.mjs",
  "./workspace-program-loader.mjs",
  "./catalog-service.mjs",
  "./offline-catalog.mjs",
  "./manifest.webmanifest",
  "./pwa.js",
  "./preferences.js",
  "./lova-icon.svg",
  "./monitor/",
  "./monitor/index.html",
  "./monitor/monitor.js"
];
const OPTIONAL_SHELL = [
  "./vendor/supabase.js"
];

async function cacheOne(cache, asset) {
  try {
    const response = await fetch(new Request(asset, { cache: "reload" }));
    if (response.ok && response.type === "basic") await cache.put(asset, response);
    return response.ok;
  } catch {
    return false;
  }
}

async function refreshRequest(request) {
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return null;
  }
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Keep the essential app shell, including the independent monitoring
    // interface, available from this device during a temporary origin outage.
    const coreResults = await Promise.all(CORE_SHELL.map(asset => cacheOne(cache, asset)));
    if (!coreResults.every(Boolean)) {
      throw new Error("تعذر تخزين ملفات LOVA الأساسية؛ ستتم إعادة محاولة التثبيت عند توفر الاتصال.");
    }
    await Promise.allSettled(OPTIONAL_SHELL.map(asset => cacheOne(cache, asset)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("lova-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Never cache cross-origin responses, especially authentication, database,
  // upload, delete, or other user-specific API traffic.
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cached = await caches.match(request) || await caches.match(new URL("./index.html", self.registration.scope).href);
      if (cached) {
        event.waitUntil(refreshRequest(request));
        return cached;
      }
      const fresh = await refreshRequest(request);
      return fresh || Response.error();
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) {
      event.waitUntil(refreshRequest(request));
      return cached;
    }
    const fresh = await refreshRequest(request);
    return fresh || Response.error();
  })());
});
