const STATIC_CACHE = "caretekk-static-v1";
const RUNTIME_CACHE = "caretekk-runtime-v1";
const IMAGE_CACHE = "caretekk-images-v1";
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/",
  "/pwa/icon-192.png",
  "/pwa/icon-512.png",
  "/pwa/icon-maskable-512.png",
  "/pwa/apple-touch-icon.png",
  "/Logo/newlogo.png",
];

const PRIVATE_PAGE_PREFIXES = [
  "/dashboard",
  "/appointments",
  "/messages",
  "/home-care",
  "/nurse",
  "/payments",
  "/records",
  "/profile",
  "/referrals",
  "/triage",
  "/care-plan",
  "/audit",
  "/provider-ledger",
  "/notifications",
];

const PRIVATE_API_PREFIXES = [
  "/api/",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting()),
  );
});

// Treat the payload as untrusted: never display its text or follow its URLs.
const NOTIFICATION_EVENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let notificationSessionRefresh = null;
async function refreshNotificationSession() {
  if (!notificationSessionRefresh) {
    const refresh = async () => {
      const response = await fetch("/api/auth/refresh", {
        method: "POST", credentials: "include", cache: "no-store", redirect: "error",
        headers: { "content-type": "application/json" }, body: "{}",
      });
      return response.ok;
    };
    // Share a single refresh and serialize with login/logout in other tabs.
    const locks = self.navigator?.locks;
    notificationSessionRefresh = (locks ? locks.request("caretekk-push-session", refresh) : refresh())
      .catch(() => false)
      .finally(() => { notificationSessionRefresh = null; });
  }
  return notificationSessionRefresh;
}
async function resolveNotification(eventId) {
  if (typeof eventId !== "string" || !NOTIFICATION_EVENT_ID.test(eventId)) return null;
  try {
    // Canonical frontend routes have no trailing slash; redirects remain blocked.
    const resolve = () => fetch(`/api/notifications/resolve/${eventId}`, {
      credentials: "include", cache: "no-store", redirect: "error",
    });
    let response = await resolve();
    if (response.status === 401 && await refreshNotificationSession()) response = await resolve();
    if (!response.ok) return null;
    const result = await response.json();
    if (result.event_id !== eventId || !/^\/(?:messages|appointments(?:\/\d+)?)$/.test(result.target_url)) return null;
    return result;
  } catch { return null; }
}

self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    let payload;
    try { payload = event.data?.json(); } catch { return; }
    const resolved = await resolveNotification(payload?.event_id);
    // Fail closed offline, signed out, or after switching to an unauthorized account.
    if (!resolved) return;
    await self.registration.showNotification("Caretekk", {
      body: "You have a consultation update. Open Caretekk to view it.",
      icon: "/pwa/icon-192.png", badge: "/pwa/icon-192.png",
      tag: `caretekk:${resolved.event_id}`, renotify: false,
      data: { event_id: resolved.event_id },
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const resolved = await resolveNotification(event.notification.data?.event_id);
    const target = new URL(resolved?.target_url || "/dashboard", self.location.origin).href;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
    if (existing) {
      await existing.navigate(target);
      await existing.focus();
    } else {
      await self.clients.openWindow(target);
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => ![STATIC_CACHE, RUNTIME_CACHE, IMAGE_CACHE].includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isPrivatePath(pathname) {
  return PRIVATE_PAGE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isPrivateApi(pathname) {
  return PRIVATE_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);

  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === "opaque")) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }

    if (fallbackUrl) {
      const fallback = await caches.match(fallbackUrl);
      if (fallback) {
        return fallback;
      }
    }

    throw error;
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request)
    .then((response) => {
      if (response && (response.ok || response.type === "opaque")) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const response = await fetchPromise;
  return response || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  // Never cache or replay advertising SDK requests or tracking beacons.
  if (["connect.facebook.net", "www.facebook.com", "facebook.com"].includes(url.hostname)) return;

  if (!isSameOrigin(url)) {
    if (request.destination === "image" || request.destination === "font") {
      event.respondWith(staleWhileRevalidate(request, IMAGE_CACHE));
    }
    return;
  }

  if (isPrivateApi(url.pathname)) {
    event.respondWith(fetch(new Request(request, { cache: "no-store" })));
    return;
  }

  if (request.mode === "navigate") {
    if (isPrivatePath(url.pathname)) {
      event.respondWith(
        fetch(new Request(request, { cache: "no-store" })).catch(async () => {
          const fallback = await caches.match(OFFLINE_URL);
          return fallback || Response.error();
        }),
      );
      return;
    }

    event.respondWith(networkFirst(request, RUNTIME_CACHE, OFFLINE_URL));
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/pwa/") ||
    url.pathname.startsWith("/Logo/") ||
    url.pathname.startsWith("/img/") ||
    request.destination === "style" ||
    request.destination === "script" ||
    request.destination === "font" ||
    request.destination === "image"
  ) {
    event.respondWith(staleWhileRevalidate(request, IMAGE_CACHE));
  }
});
