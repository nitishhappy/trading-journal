const CACHE_NAME = "trade-journal-0de54ff44e";
// Separate, persistent cache for image/video bytes (Drive, TradingView, etc.).
// Unlike CACHE_NAME above, this is intentionally NOT wiped on every service
// worker update (see activate handler) — an image cached last month should
// still be viewable offline after you've deployed ten unrelated code changes.
const IMAGE_CACHE_NAME = "trade-journal-images-v1";
const MAX_IMAGE_CACHE_ENTRIES = 300;
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./trade-security.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  // Modular JS files
  "./js/state.js",
  "./js/dom.js",
  "./js/firebase-init.js",
  "./js/utils/toast.js",
  "./js/utils/theme.js",
  "./js/utils/date.js",
  "./js/utils/image.js",
  "./js/utils/export.js",
  "./js/utils/keyboard.js",
  "./js/utils/lifecycle.js",
  "./js/services/observations.js",
  "./js/services/trades.js",
  "./js/services/journal.js",
  "./js/services/checklists.js",
  "./js/services/ai.js",
  "./js/services/candleChecklist.js",
  "./js/services/tvNotifications.js",
  "./js/services/sequenceRules.js",
  "./js/services/stocks.js",
  "./js/services/webPush.js",
  "./js/services/niftyAiDecisions.js",
  "./js/config.js",
  "./js/ui/common.js",
  "./js/ui/auth.js",
  "./js/ui/settings.js",
  "./js/ui/dashboard.js",
  "./js/ui/revision.js",
  "./js/ui/journal.js",
  "./js/ui/aicoach.js",
  "./js/ui/tradelog.js",
  "./js/ui/checklists.js",
  "./js/ui/candleChecklist.js",
  "./js/ui/tvNotifications.js",
  "./js/ui/sequenceRules.js",
  "./js/ui/stocks.js",
  "./js/ui/levels.js",
  "./css/levels.css",
  "./css/journal.css",
  "./js/utils/error-tracking.js",
  "./css/tv-notifications.css",
  "./js/data/sectors.js",
  "./js/data/daily_plan.js",
  "./js/data/rr_config.js",
  "./js/data/nifty_daily_plan.js",
  "./js/data/sensex_daily_plan.js",
  "./js/data/gold_daily_plan.js",
  "./js/data/btc_daily_plan.js",
  "./js/data/btc_historical_briefings.js",
  "./js/data/nifty_historical_briefings.js",
  "./js/data/sensex_historical_briefings.js",
  "./js/data/gold_historical_briefings.js",
  "./js/data/sp500_historical_briefings.js",
  "./js/data/eurusd_historical_briefings.js",
  "./js/data/sp500_daily_plan.js",
  "./js/data/eurusd_daily_plan.js",
  "./js/data/gold_candles.js",
  "./js/data/nifty_candles.js",
  "./js/data/sensex_candles.js",
  "./js/data/sp500_candles.js",
  "./js/data/eurusd_candles.js",
  "./js/data/scanned_stocks.js",
  "./nifty_interactive_chart.html",
  "./sensex_interactive_chart.html",
  "./gold_interactive_chart.html",
  "./btc_interactive_chart.html",
  "./sp500_interactive_chart.html",
  "./eurusd_interactive_chart.html",
  "./vantage_position_calculator.html",
  "./js/workers/liveAlertWorker.js",
  // Firebase SDK scripts — precached so the app can boot fully offline
  // even on a visit where the network never responds in time.
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js",
];

// App-shell files that change frequently during development.
// These use network-first so updates show up immediately on next load,
// instead of waiting for a manual cache-version bump.
const NETWORK_FIRST_FILES = [
  "index.html", "styles.css", "app.js", "manifest.json", "trade-security.js",
  "nifty_interactive_chart.html", "sensex_interactive_chart.html", "gold_interactive_chart.html", "btc_interactive_chart.html", "sp500_interactive_chart.html", "eurusd_interactive_chart.html", "vantage_position_calculator.html",
  "nifty_interactive_chart", "sensex_interactive_chart", "gold_interactive_chart", "btc_interactive_chart", "sp500_interactive_chart", "eurusd_interactive_chart", "vantage_position_calculator",
  "js/state.js", "js/dom.js", "js/firebase-init.js",
  "js/utils/toast.js", "js/utils/theme.js", "js/utils/date.js",
  "js/utils/image.js", "js/utils/export.js", "js/utils/keyboard.js", "js/utils/lifecycle.js",
  "js/services/observations.js", "js/services/trades.js",
  "js/services/checklists.js", "js/services/ai.js",
  "js/services/candleChecklist.js",
  "js/services/tvNotifications.js", "js/services/sequenceRules.js",
  "js/services/stocks.js", "js/services/webPush.js", "js/services/niftyAiDecisions.js",
  "js/ui/common.js", "js/ui/auth.js", "js/ui/settings.js",
  "js/ui/dashboard.js", "js/ui/revision.js", "js/ui/aicoach.js",
  "js/ui/tradelog.js", "js/ui/checklists.js", "js/ui/candleChecklist.js",
  "js/ui/tvNotifications.js", "js/ui/sequenceRules.js",
  "js/ui/stocks.js",
  "js/ui/levels.js",
  "css/levels.css",
  "js/data/sectors.js", "js/data/daily_plan.js", "js/data/rr_config.js", "js/data/nifty_daily_plan.js", "js/data/sensex_daily_plan.js", "js/data/sensex_historical_briefings.js", "js/data/sensex_candles.js", "js/data/gold_daily_plan.js", "js/data/btc_daily_plan.js", "js/data/btc_historical_briefings.js", "js/data/sp500_daily_plan.js", "js/data/eurusd_daily_plan.js", "js/data/scanned_stocks.js", "js/data/gold_candles.js", "js/data/nifty_candles.js", "js/data/sp500_candles.js", "js/data/eurusd_candles.js",
  "js/utils/error-tracking.js", "css/tv-notifications.css",
  "js/workers/liveAlertWorker.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // Cache each asset individually and tolerate failures (e.g. a CORS
      // hiccup on a cross-origin script) instead of cache.addAll(), which
      // fails the entire install if even one request fails.
      Promise.all(
        ASSETS.map((url) =>
          cache.add(url).catch((err) => console.warn("SW precache failed for", url, err))
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== IMAGE_CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ─── Web Push event handler ──────────────────────────────────────────────────
// Receive lock-screen push notifications sent from Vercel / Python backend
self.addEventListener("push", (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: "TradeLog Alert", body: event.data.text() };
    }
  }

  const title = data.title || "TradeLog Notification";
  const options = {
    body: data.body || "New market update received",
    icon: data.icon || "./icons/icon-192.png",
    badge: data.badge || "./icons/icon-192.png",
    tag: data.tag || "tradelog-alert",
    data: data.url || "./",
    vibrate: [200, 100, 200],
    requireInteraction: data.requireInteraction || false
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// ─── Notification click handler ──────────────────────────────────────────────
// When the user taps a push notification on Android, open or focus the app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // If a window is already open, focus it
      for (const client of clientList) {
        if (client.url.includes(self.registration.scope) && "focus" in client) {
          return client.focus();
        }
      }
      // Otherwise open a new window
      return self.clients.openWindow(self.registration.scope);
    })
  );
});

self.addEventListener("fetch", (event) => {
  const url = event.request.url;

  // Any image or video load from a different origin (Drive file content,
  // Drive thumbnails, TradingView snapshots, etc.) — cache it so it's
  // viewable offline later. Checking request.destination instead of
  // matching specific domains means this works for whatever CDN a given
  // link happens to resolve to, without needing to keep a domain list
  // in sync as new link types get added.
  const isCrossOriginMedia =
    (event.request.destination === "image" || event.request.destination === "video") &&
    new URL(url, self.location.href).origin !== self.location.origin;

  if (isCrossOriginMedia) {
    event.respondWith(handleImageRequest(event.request));
    return;
  }

  // Never intercept Firebase, Google APIs, Groq, Instagram, ANY backend /api/ endpoints, or ANY live market data feeds / candles — always go straight to network
  if (
    url.includes("firestore.googleapis.com") ||
    url.includes("identitytoolkit") ||
    url.includes("googleapis.com") ||
    url.includes("api.groq.com") ||
    url.includes("fonts.gstatic.com") ||
    url.includes("fonts.googleapis.com") ||
    url.includes("instagram.com") ||
    url.includes("cdninstagram.com") ||
    url.includes("youtube.com") ||
    url.includes("youtube-nocookie.com") ||
    url.includes("youtu.be") ||
    url.includes("ytimg.com") ||
    url.includes("/api/") ||
    url.includes("binance.com") ||
    url.includes("coinbase.com") ||
    url.includes("swissquote.com") ||
    url.includes("yahoo.com") ||
    url.includes("upstox.com") ||
    url.includes("tradingview.com")
  ) {
    return;
  }

  const cleanUrl = url.split('?')[0].split('#')[0];
  const isAppShellFile =
    event.request.mode === "navigate" ||
    cleanUrl.endsWith("/") ||
    NETWORK_FIRST_FILES.some((f) => {
      return cleanUrl.endsWith(f) || (f.endsWith(".html") && cleanUrl.endsWith(f.slice(0, -5)));
    });

  if (isAppShellFile) {
    // Network-first: always try to get the freshest code.
    // Falls back to cache only if the network request fails (offline).
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && event.request.url.startsWith("http")) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone).catch(() => {}));
          }
          return response;
        })
        .catch(() => 
          caches.match(event.request, { ignoreSearch: true })
            .then((cached) => cached || new Response("", { status: 504, statusText: "Offline and not cached" }))
        )
    );
    return;
  }

  // Cache-first for static assets (icons etc.) that rarely change
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (event.request.method === "GET" && response.status === 200 && event.request.url.startsWith("http")) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone).catch(() => {}));
        }
        return response;
      }).catch(() => cached || new Response("", { status: 504, statusText: "Offline and not cached" }));
    })
  );
});

// Stale-while-revalidate for cross-origin images/videos: serve the cached
// copy instantly if we have one (so it works offline and loads fast even
// online), while a background fetch quietly refreshes the cache for next
// time. If there's no cached copy yet, wait for the network — that's the
// normal "first time viewing this image" case.
async function handleImageRequest(request) {
  const cache = await caches.open(IMAGE_CACHE_NAME);
  const cached = await cache.match(request);

  const networkFetch = fetch(request)
    .then((response) => {
      // Cross-origin no-cors requests come back "opaque" (status 0, body
      // unreadable) — that's expected and still perfectly cacheable/
      // servable for an <img>/<video> tag, just not inspectable by us.
      if (response && (response.status === 200 || response.type === "opaque")) {
        cache.put(request, response.clone());
        trimImageCache(cache);
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    // Don't await it — let it refresh in the background.
    event_safeIgnore(networkFetch);
    return cached;
  }

  const fresh = await networkFetch;
  return fresh || new Response("", { status: 504, statusText: "Offline and not yet cached" });
}

// Prevents an unhandled-rejection warning for the fire-and-forget background
// refresh above without changing its behavior.
function event_safeIgnore(promise) {
  if (promise && typeof promise.catch === "function") promise.catch(() => {});
}

// Keep the image cache from growing forever over months of use. The Cache
// API preserves insertion order in practice, so deleting from the front
// approximates least-recently-added eviction — good enough for a personal
// app's storage housekeeping.
async function trimImageCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_IMAGE_CACHE_ENTRIES) return;
  const excess = keys.length - MAX_IMAGE_CACHE_ENTRIES;
  for (let i = 0; i < excess; i++) {
    await cache.delete(keys[i]);
  }
}