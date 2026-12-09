# Trade Journal — README

A private, installable (PWA) daily trading journal. Built with vanilla HTML/CSS/JS + Firebase (Firestore). Designed for Android, installable as a home-screen icon via Chrome's "Add to Home Screen."

---

## Hosting & Architecture

| Component | Technology |
|-----------|-----------|
| **Hosting Platform** | Vercel |
| **Database** | Firebase Firestore (no Firebase Hosting) |
| **API Layer** | Vercel Serverless Functions (`/api/`) |
| **Authentication** | Firebase Auth (optional) |

### How It Works
- **Static files** (HTML/CSS/JS) → Served by Vercel
- **Firebase Auth** → User login (email/password, optional)
- **Firestore** → Database for all app data
- **Vercel API** (`/api/tvWebhook`, `/api/sendPush`) → Handles TradingView webhooks and VAPID Web Push notifications (RFC 8291/8292) directly to Service Worker (`sw.js`) for lock-screen popups on mobile devices.

### Key Files & Data Layer
- `vercel.json` — Vercel routing configuration & rewrite rules for consolidated API endpoints
- `docs/VERCEL_FUNCTION_BUDGET.md` — Persistent source of truth for Vercel Serverless Function budget (5/12 functions active)
- `api/livePrices.js` — Multi-asset live spot price aggregator (Nifty, Gold, S&P 500, BTC)
- `api/marketCandles.js` — Consolidated 5M candlestick feed for all assets (`symbol=NIFTY|GOLD|BTC|SP500`)
- `api/tvWebhook.js` — Vercel serverless function for TradingView webhooks & Web Push trigger
- `api/sendPush.js` — Vercel serverless endpoint for dispatching encrypted VAPID push notifications
- `api/tvRegisterToken.js` — TradingView webhook token registration endpoint
- `api/_lib/` — Helper module directory (`firebase-admin.js`, `sequenceEngine.js`, `vapidConfig.js`) excluded from Vercel function count
- `js/services/webPush.js` — Frontend Web Push subscription manager & Firestore registration
- `nifty_interactive_chart.html` — Interactive TradingView Lightweight Charts level dashboard with real-time Upstox `/api/niftyCandles` feed, IST timezone, clickable price lines, vertical timestamp markers, and desktop alerts
- `js/data/*_daily_plan.js` — Offline-first local data files (`nifty_daily_plan.js`, `gold_daily_plan.js`, `sp500_daily_plan.js`, `btc_daily_plan.js`) protected by Node.js Quality Gate auto-rollback
- `app.js` — **Client-side entry point** (not a server file)

---

## ⚡ Vercel Serverless Function Architecture & Budget (Hard Limit: 12)

This deployment enforces a hard limit of **12 Serverless Functions** (Vercel Hobby plan). 

To optimize function capacity and maintain high platform headroom:
1. **Helper Relocation**: Internal non-handler utility modules (`firebase-admin.js`, `sequenceEngine.js`, `vapidConfig.js`) sit in `api/_lib/` to prevent Vercel from compiling them as serverless function entry points.
2. **Endpoint Consolidation**: Candlestick endpoints (`niftyCandles`, `goldCandles`, `btcCandles`, `sp500Candles`) are unified under `/api/marketCandles.js`, with transparent `vercel.json` rewrite routing.
3. **Dormant Code Retirement**: Legacy `latestGoldPrice.js` and duplicate `registerPush.js` are retired.

**Current Active Functions (5 / 12 — SAFE Status, 7 Available Slots)**:
1. `api/livePrices.js`
2. `api/marketCandles.js`
3. `api/sendPush.js`
4. `api/tvRegisterToken.js`
5. `api/tvWebhook.js`

---

## 🔔 Lock-Screen & Background Web Push Notification Architecture

TradeLog supports true **Lock-Screen & Background Web Push Notifications** (RFC 8291 / RFC 8292 VAPID Protocol). Notifications fire on mobile devices (Android / iOS 16.4+) and desktop browsers even when the app is **completely closed or screen-locked**.

### Flow & Components
```
[ Python AI Sync / TV Webhook / Sequence Rules ]
                       │
                       ▼ (HTTP POST)
        [ Vercel API: /api/sendPush.js ] ── (VAPID Signed)
                       │
                       ▼
         [ Google FCM / Apple APNs Push ]
                       │ (OS Wakes Up SW)
                       ▼
       [ Service Worker: sw.js ('push') ] ──► [ Lock-Screen Pop-Up Banner ]
```

1. **VAPID Key Configuration (`api/vapidConfig.js`)**:
   - Encrypted payloads are signed using VAPID keys (`PUBLIC_VAPID_KEY` / `PRIVATE_VAPID_KEY`).
2. **Device Registration (`js/services/webPush.js` & `/api/sendPush.js`)**:
   - When the user enables notifications or clicks **▶ Test Lock-Screen Push Notification** in Settings, `subscribeUserToPush()` requests browser permission (`Notification.requestPermission()`) and registers a `PushSubscription`.
   - Token payloads are safely saved into Firestore (`pushSubscriptions` collection) via Firebase Admin SDK (`/api/sendPush` with `action: 'register'`).
3. **Background Service Worker Listener (`sw.js`)**:
   - Listens for background `"push"` events and invokes `self.registration.showNotification(title, options)`.
   - Tapping the banner focuses or opens the TradeLog app via `notificationclick`.
4. **Push Dispatchers**:
   - **Daily Briefings (`sync_briefing_to_daily_plan.py`)**: Automatically dispatches push alerts when Nifty, Gold, BTC, or S&P 500 levels are published.
   - **Live Signals (`api/tvWebhook.js`)**: Automatically dispatches push alerts for incoming TradingView alerts and Telegram signals.

---

## How to use

### 1. Sign in
- Single-user email/password auth.
- First time: enter any email + password (6+ chars) and tap **Create account**.
- Next time: tap **Sign in**.

### 2. Dashboard
- Shows **all observations**, sorted by date (newest first), grouped under "Today / Yesterday / [date]" headers.
- Tap **+** (floating button, bottom-right) to add a new observation.

### 3. Adding/editing an observation
Each observation can have:
- **Text** (free-form notes)
- **Web link** (optional)
- **Image** (optional — stored as compressed base64, max ~900KB)
- **Tags** (comma-separated, searchable)
- **Folder** (Behaviour / Technical / To Do / any custom folder)
- **Priority** (Low / Medium / High — default Medium) — sets the colored stripe on the tile (green/amber/red)

If neither image nor link is provided, the **text fills the entire tile**.

Tap the **pencil (✎)** icon on any tile to edit it — all fields are editable, including image and folder/priority. Delete is available from the edit screen.

### 4. Folders
- Default folders: **Behaviour, Technical, To Do**.
- Tap **+** in the folder tab bar to create a custom folder.
- Tap a folder tab to filter the dashboard to that folder.

### 5. Copy to folder (with priority)
- Tap the **copy (⧉)** icon on a tile to add it to another folder.
- Choose the target folder and a priority **for that folder** (default Medium).
- This does **not duplicate** the observation — it's the same entry, now visible in multiple folders, each with its own priority/stripe color. Editing the text/image/etc. in one place updates it everywhere.
- In the "All" view, tiles show small pills indicating which folders they belong to.

### 6. Search
- The search bar filters by observation text or tags (across the currently selected folder).

### 7. Images
- Tap any image to view it full-screen (lightbox).

### 8. Installing as an app (Android)
1. Open the app URL in Chrome on Android.
2. Tap the **⋮** menu → **Add to Home screen** (or Chrome will show an install banner automatically).
3. The app opens full-screen with its own icon, no browser bar.

---

## Setup / Firebase configuration

Firebase project: `trade-journal-4271e`

Required Firebase services:
- **Authentication** → Email/Password provider enabled
- **Firestore Database** → in production mode, with rules from `firestore.rules` deployed

### Deploying Firestore rules
```
firebase deploy --only firestore:rules
```
(or paste contents of `firestore.rules` into Firebase Console → Firestore → Rules)

### Data structure
```
users/{uid}/observations/{obsId}
  - text: string
  - link: string
  - imageBase64: string | null
  - tags: string[]
  - folder: string          // primary folder
  - priority: "low" | "medium" | "high"   // priority in primary folder
  - folderPriorities: { [folderName]: "low"|"medium"|"high" }  // extra folders + their priority
  - createdAt: timestamp
  - updatedAt: timestamp

users/{uid}/folders/{folderId}
  - name: string
  - createdAt: timestamp
```

---

## Hosting

The app is static (HTML/CSS/JS) — no build step. Can be hosted on:
- Firebase Hosting (`firebase deploy --only hosting`)
- GitHub Pages
- Any static host

---

## Changelog

### v2.3.101 - 09 Dec 2026 - Observation Draft Auto-Save (New Mode)
- **LocalStorage Auto-Save & Restore for New Observations** ([js/ui/dashboard.js](js/ui/dashboard.js)):
  - Automatically saves in-progress **New Observation** drafts to `localStorage` (`tradelog_obs_draft_v1`) on input/change (250ms debounce), link/image/tag updates, `beforeunload`, and when closing the modal via backdrop click or `✕` (displaying a `"Draft saved"` toast).
  - Preserves all observation fields (`entryType`, `entryName`, `docLink`, `text`, `links`, `images`, `imagePending`, `tags`, `folder`, `priority`, and `journalDate`), with a graceful fallback that omits oversized base64 images if `localStorage` quota is exceeded.
  - Automatically restores any non-empty draft when reopening **New Observation** with an `"📝 Unsaved draft restored"` banner and a **Discard Draft** button.
  - Explicitly clears the draft on **Cancel**, **Discard Draft**, or successful **Save** / **+ Add another**; **Edit Observation** mode remains untouched.

### v2.3.100 - 07 Dec 2026 - Observation Link Names in Lightbox & Auto-Hyperlinked Observation Text
- **Named Observation Links & Lightbox Header**:
  - Added an optional **Link name** input (`.obs-link-name-input`) alongside the URL input in the observation create/edit modal ([index.html](index.html), [js/ui/dashboard.js](js/ui/dashboard.js)), storing `{ url, name }` objects in `obs.links` with full backward compatibility for legacy plain-string links.
  - Added `#lightbox-title` in the image lightbox ([index.html](index.html), [js/ui/common.js](js/ui/common.js), [styles.css](styles.css)) so clicking a rendered preview image from a named link (Google Drive file/folder or TradingView snapshot) displays the assigned link name as the lightbox header (and hides it for unnamed/uploaded images).
  - Updated `js/utils/image.js`, `js/ui/journal.js`, `js/ui/revision.js`, `js/ui/revision1.js`, `js/services/ai.js`, and `js/utils/export.js` to normalize `{ url, name }` link entries safely, pass link names to the lightbox across Dashboard, Journal, and Revision tabs, and include link names in search matching.
- **Auto-Hyperlinked URLs in Observation Text**:
  - Added `linkifyText()` in `js/utils/image.js` to safely HTML-escape observation notes and render `http://`, `https://`, and `www.` URLs as clickable hyperlinks (`target="_blank" rel="noopener noreferrer"`) across Dashboard tiles, Journal observations, Revision cards, Stocks observations (`js/ui/stocks.js`), and PDF exports.

### v2.3.99 - 11 Nov 2026 - S&P 500 Strict TradingView Feed & Timestamp Alignment Fix
- **Enforced TradingView Single Source of Truth (`/api/marketCandles?symbol=SP500`)**:
  - Removed the Yahoo Finance `^GSPC` fallback from `api/marketCandles.js` for `SP500` when Firestore `sp500_candles` is stale (`> 45 min`), preventing RTH-only Yahoo candles from being stitched onto TradingView bars and causing price/EMA spikes.
  - Endpoint now returns stored TradingView candles with `stale: isStale` and `latestTimestamp`, or `DATA_UNAVAILABLE` when empty.
- **Fixed `+5h 30m` Timestamp Double-Shift in S&P 500 Local Vault**:
  - Fixed `sync_sp500_candles()` in `Utilities/common_ai_ticker_utilities/market_data_store.py` where `.timestamp()` on a timezone-naive Pandas `Timestamp` treated local IST timestamps as UTC, shifting all synced TradingView epochs forward by `+19,800s` (+5h 30m).
  - Repaired historical shifted rows in `sp500_market_data.db`, rebuilt `15m`/`1h`/`1d` tables, and re-exported `js/data/sp500_candles.js` with true UTC epochs.
- **Hardened S&P 500 Interactive Chart Live Merge (`sp500_interactive_chart.html`)**:
  - Updated `loadRealSp500Candles()` to request `timeframe=5m&limit=500` (instead of `limit=5` / `timeframe=15m`) and strictly merge only responses where `source === 'TRADINGVIEW'`.

### v2.3.98 - 04 Nov 2026 - Interactive Chart Persistent Notification Preference & Mobile PWA Delivery Fix (All 6 Charts)
- **Persistent Notification Preferences (`localStorage`)**:
  - Resolved root cause where `alertsEnabled` was only stored in an in-memory variable (`let alertsEnabled = false;`) without `localStorage` persistence, causing alert notifications to be reset to disabled every time the chart was reloaded, refreshed, or restored by the mobile browser.
  - Added `initAlertsSettings()` running on `DOMContentLoaded` before chart initialization, reading both asset-specific (`chart_alerts_enabled_<asset>`) and global (`interactive_chart_alerts_enabled`) keys from `localStorage`.
  - Added `updateAlertsButtonUI()` ensuring the bell icon reflects the active state (`alert-on` green highlight vs `alert-off` red outline) and tooltip title immediately on load and on click.
- **Android / Mobile PWA ServiceWorker Notification Dispatch**:
  - Fixed `dispatchDesktopNotification()` where calling `new Notification()` threw `TypeError: Illegal constructor` in mobile Chrome / Android PWA standalone mode.
  - Now dispatches via `navigator.serviceWorker.getRegistration().then(reg => reg.showNotification(title, options))` with fallback to `new Notification()` on desktop.
- **AudioContext Autoplay Policy & Permission Handling**:
  - Implemented `getChartAudioContext()` to reuse and resume an unlocked AudioContext instance upon user click of the alert button, preventing subsequent candle crossing chimes from being blocked by browser autoplay policies.
  - Added explicit notification permission check/request handling with user-facing toasts if notifications are blocked in browser site settings.

### v2.3.97 - 03 Nov 2026 - Instant 1-Click Calendar Date Jump to First Bar & Detached DOM Bubbling Fix (All 6 Charts)
- **Instant 1-Click Calendar Date Jump to First Bar**:
  - Selecting any date tile in the custom TradingView calendar now **immediately executes the jump** to that date without requiring additional clicks.
  - If hours and minutes are omitted (blank), executeCustomJump() automatically resolves to the **first possible bar** of that day via getFirstCandleOnDate(year, month, day) (e.g. 09:15 AM for Indian indices, 09:30 AM for S&P 500, 00:00 for 24/7 markets) and smoothly scrolls the chart timescale to that bar.
  - The date picker popover only dismisses *after* the chart jump has been successfully executed.
- **Detached DOM Element Bubbling Fix**:
  - Resolved root cause where 
enderTvCalendarGrid() re-rendered the day cells (gridEl.innerHTML = '') on click, detaching the clicked tile from the DOM while the click event was still bubbling. When document.addEventListener('click') fired, popover.contains(e.target) returned alse for the detached element, immediately hiding the popover without taking action.
  - Added event.stopPropagation() to #replay-datepicker-popover, month navigation buttons, and individual calendar day tiles.
  - Added detached DOM element guard if (!document.body.contains(e.target)) return; in the document outside-click listener.

### v2.3.96 - 03 Nov 2026 - First Bar Auto-Detection on Date Selection & Persistent In-DOM Calendar (All 6 Charts)
- **First Bar Auto-Detection When Time Is Not Provided**:
  - Implemented `getFirstCandleOnDate(year, month, day)`: When a date is selected and no time is entered (or left blank), the standalone jump and replay jump automatically locate and focus on the **very first possible candle bar** of that session (e.g. 09:15:00 for Indian indices, 00:00:00 for 24/7 markets).
  - Dynamic visual target hint: Right below the day grid, a live chip indicates the target: `Target: 02 Nov 2026 • First Bar (09:15 AM)` with real-time feedback when typing hours/minutes or clicking session chips.
  - Added a dedicated `First Bar` time chip and enabled double-clicking any calendar day tile to instantly jump to that date's first bar.
- **Persistent In-DOM Calendar Interaction**:
  - Entire custom calendar component renders strictly inside the DOM hierarchy within `#replay-datepicker-popover`.
  - Clicks on calendar day tiles, month navigation chevrons, time steppers, or chips are self-contained, completely eliminating premature popover dismissal and ensuring seamless jump execution.

### v2.3.95 - 03 Nov 2026 - Mobile-Friendly Responsive Asset Toolbar in Levels View
- **Root Cause Resolution for Negative-Axis Flex Overflow**:
  - Fixed mobile overflow bug where `justify-content: center` centered overflowing items symmetrically, pushing the leftmost button (`NIFTY`) into negative coordinate space (`x < 0`) which browser scrolling cannot reach.
  - Replaced restrictive inline styles with `.levels-asset-toolbar` utilizing `justify-content: flex-start; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none;` with responsive centering on desktop screens (`min-width: 860px`).
- **Touch-Friendly Pill Sizing & Active Asset Auto-Scroll**:
  - Enforced `flex: 0 0 auto` and `white-space: nowrap` across all asset buttons so they never squash or truncate, allowing smooth horizontal swipe across all 6 assets (NIFTY, SENSEX, GOLD, BTC, S&P 500, EUR/USD).
  - Added programmatic smooth scroll-into-view on asset button selection and on switching to the Levels view, guaranteeing the active asset is always in view.
  - Preserved unread notification badges and glow effects during asset switches.

### v2.3.95 - 03 Nov 2026 - Mobile Responsive Option B Header Across All 6 Interactive Charts
- **Two-Line Left Lockup on Mobile (< 640px)**:
  - Resolved mobile viewport overlap where asset title, price ticker, status capsule, and Sizer collided on screens under 420px.
  - Organized `.header-left` into an ultra-clean 2-line lockup: Line 1 displays Asset Title (`NIFTY 50`, `SENSEX`, etc.) + Timeframe pill (`5M`) with `white-space: nowrap`; Line 2 displays the financial price ticker and percentage gain.
  - Compact action buttons: Scaled right-hand action group (`Sizer`, `Bell`, `Levels`) to fit cleanly alongside the ticker without wrapping or overflow.
  - Streamlined Status Capsule on narrow screens (< 480px): Retains the live emerald/gray dot and candle close countdown (`● 02:18`), shifting text into the tap popover for maximum horizontal breathing room.

### v2.3.94 - 03 Nov 2026 - Modernized Option B Chart Header & Dedicated Bell Button Across All 6 Interactive Charts
- **Full Rollout to All 6 Asset Charts**:
  - Implemented the modern Option B header and expandable floating glass tools pill across all 6 interactive charts: `nifty_interactive_chart.html`, `sensex_interactive_chart.html`, `btc_interactive_chart.html`, `gold_interactive_chart.html`, `sp500_interactive_chart.html`, and `eurusd_interactive_chart.html`.
  - Ultra-slim 38px top header featuring typographic price ticker (`Current Price` + `Points Gain` + `% Gain`), zero indicator clutter in the OHLC bar, and sleek monochromatic status capsule (`● Live / Closed • MM:SS`) with telemetry popover.
- **Dedicated Notifications Bell Button & Vivid Accent Aesthetics**:
  - Dedicated `Notifications` bell button next to Sizer with pure SVG bell icon (Green `#10b981` when notifications are active, Red `#f43f5e` when paused).
  - Warm mustard orange `Sizer` button (`#fbbf24`), rich purple `Levels` button (`#c084fc`, active `#8b5cf6`), and vivid cyan `Snap` button (`#38bdf8`) with rich purple glows for active tools.
- **AI Briefing Pin Clearance & Asset Formatting**:
  - Floating tools pill positioned at `top: 32px; left: 12px;` to safely clear the AI Briefing vertical pins rendered at `y = 4..24px`.
  - Strict preservation of asset-specific numeric precision (Indian INR formatting for Nifty/Sensex, USD currency prefix for BTC/Gold/S&P, 4-5 decimals for Forex EUR/USD) and dual timeframe selectors (5M/15M) on BTC and Gold.

### v2.3.93 - 03 Nov 2026 - Custom Dark TradingView Calendar Component & Standalone Chart Jump (All 6 Interactive Charts)
- **Standalone Chart Viewport Jump (Non-Replay)**:
  - Added standalone chart jumping via `📍 Jump to Date` and standalone `📅 Jump` pill: smoothly navigates and centers the chart timescale on any historical date and time without slicing candles or forcing replay mode, keeping developing live candles and full context intact.
  - The collapsed floating toolbar now presents a dual trigger group: `[📅 Jump]` (for 1-click standalone chart date navigation anytime) and `[⏪ Replay ▲]` (for expanding the full replay toolbar).
- **Custom Dark Glassmorphic TradingView Calendar Component**:
  - Replaced the browser-default native white/blue 90's calendar widget with a 100% bespoke, dark glassmorphism TradingView-grade calendar & time picker component matching each asset's color palette.
  - Features month/year navigation (`‹ November 2026 ›`), Monday-to-Sunday 7-column day tiles with active day selection and today indicators, hour/minute steppers, one-click asset-specific session time chips (e.g. 09:15, 12:00, 15:30), quick presets (`📍 Briefing`, `🌅 Day Open`, `🎯 Live`), and distinct dual action buttons: `📍 Jump to Date` (standalone navigation) and `⏪ Replay` (replay slice & run).

### v2.3.92 - 03 Nov 2026 - Collapsible Floating Replay Bar & TradingView-Style Date/Time Picker (All 6 Interactive Charts)
- **Collapsible Floating Replay Toolbar by Default**:
  - Floating Replay Toolbar (`nifty_interactive_chart.html`, `sensex_interactive_chart.html`, `btc_interactive_chart.html`, `gold_interactive_chart.html`, `eurusd_interactive_chart.html`, `sp500_interactive_chart.html`) now collapses by default into a sleek, compact trigger pill (`⏪ Replay ▲`) right above the chart time axis.
  - Clicking the trigger pill smoothly expands the full replay toolbar (`📅 Jump`, `⏪ Start`, `◀ Step`, `▶ Play`, `Step ▶`, `✕`), while clicking `✕` collapses it back anytime to keep the chart view clean and unobstructed.
  - Active playback indicator: When replaying candles in the background while collapsed, the trigger pill displays `⏪ Replaying ▲`.
- **TradingView-Inspired Date & Time Picker ("📅 Jump")**:
  - Added a dedicated Date & Time jump button directly in the floating toolbar across all 6 interactive charts.
  - Opens a dark glassmorphic popover with HTML5 native `datetime-local` input (full mobile & desktop calendar/clock wheels), dynamic `min`/`max` bounds reflecting available candle history, and quick preset shortcuts (`📍 Briefing`, `🌅 Day Open`, `🎯 Live`).
  - Supports keyboard shortcuts (Enter to jump, Escape to close) and auto-closes when clicking outside.
  - Slices candles and updates chart series, technical indicators, OHLC header, and auto-scrolls to the selected candle.

### v2.3.91 - 03 Nov 2026 - Restore Vivid Accent Aesthetics & Dedicated Notifications Bell Header Button
- **Dedicated Notifications Bell Button (
ifty_interactive_chart.html)**:
  - Restored the notifications toggle button directly on the primary header next to Sizer, displaying strictly an SVG bell icon with zero text.
  - Dynamically switches state between Green Bell when notifications are active (#10b981 glow) and Red Bell when notifications are off (#f43f5e).
- **Restored Vivid Distinctive Accents (
ifty_interactive_chart.html)**:
  - Re-introduced mustard orange accent on Sizer (#fbbf24), rich purple on Levels (#c084fc), and vivid cyan on Snap (#38bdf8).
  - Standardized the active toggle state on all interactive tools (Lines ON, High R:R, Fit) to an illuminated royal purple accent glow (#8b5cf6).

### v2.3.90 - 03 Nov 2026 - Modernize & Refine Interactive Chart: Monochromatic Glass Aesthetic & Pin Clearance
- **Monochromatic Professional Aesthetic (
ifty_interactive_chart.html)**:
  - Eliminated rainbow button styling and consumer emojis across the top header and floating toolbar. All buttons now share a cohesive, high-end slate/zinc palette (#94a3b8) with subtle transparent glass hover states.
  - Replaced the heavy boxed border around the price ticker with seamless, clean typography (22,947.55  +12.95 (+0.06%)).
  - Redesigned the status capsule into an understated, borderless indicator (● Closed • 04:57), eliminating the stamped red box effect.
- **Chart Pin Clearance & Toolbar Optimization (
ifty_interactive_chart.html)**:
  - Relocated the floating tools pill from 	op: 10px to 	op: 32px, completely clearing the top 0-28px canvas zone so it never occludes or collides with the purple AI Briefing pins (10:31 AM, etc.).
  - Compacted button labels (streamlined High R:R without long baseline text strings) and unified trigger aesthetics.

### v2.3.89 - 03 Nov 2026 - Configure Dedicated Multi-Asset Candle Export Limits (Rolling 5,000 Bars Window)
- **Asset Config Managed Candle Rolling Window (`market_data_store.py`, `config_<asset>.txt`, `js/data/<asset>_candles.js`)**:
  - Implemented `get_candle_export_limit(asset, timeframe)` in `market_data_store.py` that dynamically reads `CANDLE_EXPORT_LIMIT_5M` and `CANDLE_EXPORT_LIMIT_15M` directly from each asset's configuration file (`config_<asset>.txt`).
  - Added descriptive documented parameters `CANDLE_EXPORT_LIMIT_5M=5000` (~3.25 months of 5m bars) and `CANDLE_EXPORT_LIMIT_15M=2500` (~5 months of 15m bars) across all asset setups (`config_nifty.txt`, `config_sensex.txt`, `config_btc.txt`, `config_sp500.txt`, `config_gold.txt`).
  - Enforced `ORDER BY epoch DESC LIMIT <limit>` with chronological `.sort_values(by="epoch")` across all 5 candle exporters (`export_nifty_candles_js`, `export_sensex_candles_js`, `export_sp500_candles_js`, `export_btc_candles_js`, `export_gold_candles_js`).
  - Protects Vercel static CDN payload and Android mobile PWA memory by capping client bundles strictly under 600 KB while allowing the local SQLite database to retain an unlimited 100K+ bar historical vault indefinitely on laptop.

### v2.3.88 - 03 Nov 2026 - Declutter Interactive Chart Header: Option B Expandable Floating Pill & Clean Ticker
- **Decluttered Single-Row Header (
ifty_interactive_chart.html)**:
  - Eliminated the second stacked .chart-toolbar and consolidated navigation into an ultra-slim 38px top header bar, reclaiming ~54px of vertical height for the price chart canvas.
  - Simplified the price readout to strictly display **Current Price**, **Points Gain**, and **Percentage Gain** (e.g. 24,168.00  +18.50 (+0.42%)). Completely removed redundant O:, H:, L:, C: text and detached technical indicator values from the price bar.
  - Consolidated system feed status, 5M bar close countdown, SQLite local vault telemetry, and auto-refresh timer into an interactive capsule (● LIVE • 04:12) with a clean click popover for secondary actions.
- **In-Chart Expandable Floating Glass Pill (
ifty_interactive_chart.html)**:
  - Moved chart view/navigation controls (Fit, Snap, Indicators ▾, ⭐ High R:R, Add Line, Lines ON) into a floating glassmorphic pill docked inside the chart canvas.
  - Collapsed into an unobtrusive [🛠️ Chart Tools ▾] badge by default that expands on click into full icon controls with auto-close on outside click.

### v2.3.87 - 03 Nov 2026 - Extend Local SQLite Candle Vault & Dual-Mode Environment Bridge to BTC, S&P 500, and Sensex
- **Multi-Asset Local SQLite Vault Integration (`btc_interactive_chart.html`, `sp500_interactive_chart.html`, `sensex_interactive_chart.html`, `market_data_store.py`)**:
  - **Bitcoin (BTC/USD)**: Implemented `export_btc_candles_js()` exporting up to 5,000 5-minute and 2,500 15-minute continuous bars from `btc_market_data.db` (which holds 19,187 candles from August 2026) into `js/data/btc_candles.js`. Wired dual-mode Port 8080 bridge + `#vault-telemetry-badge` in `btc_interactive_chart.html`.
  - **S&P 500**: Implemented `export_sp500_candles_js()` exporting 2,436 5-minute continuous bars from `sp500_market_data.db` into `js/data/sp500_candles.js`. Wired dual-mode bridge + `#vault-telemetry-badge` in `sp500_interactive_chart.html`.
  - **BSE Sensex**: Initialized dedicated local SQLite database (`sensex_market_data.db`) seeded with 1,499 continuous 5-minute bars. Implemented `export_sensex_candles_js()` and wired dual-mode bridge + `#vault-telemetry-badge` in `sensex_interactive_chart.html`.
  - **Automated Multi-Asset Briefing Hook (`sync_briefing_to_daily_plan.py`)**: Every briefing sync run now automatically updates and exports candle stores for all active assets.

### v2.3.86 - 03 Nov 2026 - Fix Mismatched Level Card Confirmation Wording in Interactive Charts
- **Historical Level Card Wording Fix (`nifty_interactive_chart.html`, `sensex_interactive_chart.html`, `gold_interactive_chart.html`, `btc_interactive_chart.html`, `sp500_interactive_chart.html`, `eurusd_interactive_chart.html`)**:
  - Resolved bug where historical trading plan cards (e.g., Oct 06, Oct 07) displayed outdated static trigger logic from an unrelated briefing (Oct 26) due to unbounded distance matching in `getConfirmationPriceAction()`.
  - Added direct fast-path return when `lvl.behavior` already contains authentic, descriptive confirmation logic parsed directly from that day's plan (0ms instant rendering with zero redundant loops).
  - Passed unified historical briefings arrays (`<asset>HistoricalBriefings || <asset>DailyPlanSummary`) to `getConfirmationPriceAction()` instead of rolling daily summaries only.
  - Enforced a strict 4-hour maximum matching window (`MAX_DIFF_MS = 14400000`) so historical dates never latch onto distant briefings from weeks away.

### v2.3.85 - 03 Nov 2026 - Fix Telemetry Badge ID Collision & Correct Market Hours Timestamp Offset
- **Telemetry Badge Collision Fix (`nifty_interactive_chart.html`)**:
  - Resolved DOM id collision where `#feed-status-badge` was being overwritten by `updateFeedStatusBadge(candles)` with `MARKET CLOSED`.
  - Promoted `#vault-telemetry-badge` to the chart title bar directly alongside `NSE:NIFTY50 (5M)` so `💻 Local Vault (4,050 Bars)` / `☁️ Cloud Feed (30D)` is immediately visible without scrolling.
  - Decoupled market open/closed status (`#market-status-badge`) from storage telemetry (`#vault-telemetry-badge`).
- **Nifty Market Hours Timestamp Fix (`js/data/nifty_candles.js`, `market_data_store.py`)**:
  - Removed duplicate `+ IST_OFFSET_SEC` (+19,800s) from `export_nifty_candles_js()` in `market_data_store.py`.
  - Re-exported 4,050 continuous candles, ensuring exact NSE trading hours alignment from 09:15 AM to 03:25 PM with zero post-market drift.

### v2.3.84 - 03 Nov 2026 - Local SQLite Candle Vault Integration & Seamless Dual-Mode Environment Bridge for Nifty Interactive Chart
- **Nifty Local SQLite Vault Integration (`nifty_interactive_chart.html`, `market_data_store.py`, `sync_briefing_to_daily_plan.py`)**:
  - Implemented `export_nifty_candles_js()` in `common_ai_ticker_utilities/market_data_store.py` to continuously export up to 5,000 5-minute and 15-minute candles (~3 months of continuous data from `nifty_market_data.db`) into `trading-journal/js/data/nifty_candles.js`.
  - Added automated export hook in `sync_nifty_candles()` and `sync_briefing_to_daily_plan.py` to keep local candle datasets continuously refreshed on every briefing run.
  - Upgraded `nifty_interactive_chart.html` with intelligent dual-mode environment switching:
    - **Local Vault Mode**: When running on laptop (localhost or local Port 8080 CORS server), chart connects to local SQLite vault containing 4,050+ continuous candles (dating back to August 2026) and merges today's live Upstox ticks, enabling infinite historical replay without broker 30-day cutoffs.
    - **Cloud Mobile Mode**: When running on Android phone PWA via Vercel (where port 8080 is unreachable), the probe cleanly aborts in 1.2s and serves the lightweight rolling 30-day cloud feed from `/api/marketCandles`.
  - Added real-time telemetry badge (`#feed-status-badge`) in chart header clearly displaying active connection: `💻 Local Vault (4,050+ Bars)` or `☁️ Cloud Feed (30D)`.

### v2.3.83 - 03 Nov 2026 - Fix Candle Hover & Click OHLC Header Values Across All Interactive Charts
- **Interactive Chart Telemetry Header Fix (`nifty_interactive_chart.html`, `sensex_interactive_chart.html`, `sp500_interactive_chart.html`, `eurusd_interactive_chart.html`, `btc_interactive_chart.html`, `gold_interactive_chart.html`)**:
  - Resolved TradingView Lightweight Charts `v4.1.1` breaking API migration where `param.seriesPrices` was deprecated and removed in favor of `param.seriesData`.
  - Updated `updateOHLCHeader(param)` across all 6 asset charts to inspect `param.seriesData` with fallback to `param.seriesPrices` and direct timestamp matching (`currentCandlesArray.find(c => c.time === param.time)`).
  - Updated EMA 9 and Volume series extraction to read from `param.seriesData.get(...)` (`.value` or `.close`), ensuring dynamic indicator values update alongside the hovered candle.
  - Wired `updateOHLCHeader(param)` directly into `chartInstance.subscribeClick` across all charts so clicking or tapping on any candle (on desktop and Android mobile PWA) immediately updates the header values.

### v2.3.82 — 30 Oct 2026 — Fix SyntaxError in dashboard.js Legacy Comment Block
- **Module Parsing Fix (`js/ui/dashboard.js`)**:
  - Removed accidental uncommented block closure `});` at line 144 within the legacy commented-out block of `js/ui/dashboard.js` that caused `Uncaught SyntaxError: Unexpected token '}'`.
  - Re-validated all JS files via `node -c` to ensure clean ES module compilation across the app.

### v2.3.81 — 30 Oct 2026 — Journal Tab: Collapsible Observation & Trade Subgroups & Strict Journal-Only Filter
- **Collapsible Observation & Trade Section Headers (`index.html`, `css/journal.css`, `js/ui/journal.js`, `js/dom.js`)**:
  - Added collapsible headers for both Observations and Trades across Day View and All Dates timeline view with interactive indicator chevrons (`▶` / `▼`).
  - Observations are collapsed by default to prioritize focus on realtime trades.
  - Global "Expand All" and "Collapse All" toolbar buttons now also synchronize sub-section expand/collapse states.
- **Strict Journal-Only Observation Filtering & Date Isolation (`js/ui/journal.js`, `js/ui/dashboard.js`)**:
  - Fixed observation grouping logic by replacing timestamp fallback with strict `isJournalObs()` validation (requiring an explicit `journalDate` string). General Dashboard observations no longer leak into Journal views.
  - Added modal cleanup in `js/ui/dashboard.js` (`obsModalClose`, `obsCancelBtn`, backdrop click) to ensure `state.journalPendingDate` is reliably reset.

### v2.3.80 — 30 Oct 2026 — Journal Tab: "All Entries" Timeline Feed with Collapsible Dates
- **"All Entries" Timeline View (`index.html`, `css/journal.css`, `js/ui/journal.js`, `js/dom.js`, `js/state.js`)**:
  - Added an `[ All ]` toggle button to the Journal calendar navigation bar alongside `◀`, `Date Picker`, `▶`, and `[ Today ]`.
  - When in "All" mode, renders all historical Journal Trades and Journal Observations grouped chronologically by date in reverse order (newest trading days first).
  - Implemented collapsible accordion date headers (`📅 <Date>`) with live count badges (`💡 X Obs • ⚡ Y Trades`), expand/collapse chevron animation, and individual state persistence.
  - Added "Expand All" and "Collapse All" global toolbar controls for effortless one-click navigation across the entire journal history.
  - Added `Focus Day ↗` button on each date card header, enabling instant single-day focus switching right back to Day View for that specific date.
  - Preserved single-day navigation workflow: clicking `[ Today ]`, `◀`, `▶`, or choosing a date in the date picker automatically returns to the focused single-day view.

### v2.3.79 — 29 Oct 2026 — Fix Observation / Journal / Strategy Save Hang & Eliminate Firestore Quota Drain
- **Optimistic IndexedDB-Backed Firestore Writes (`js/firebase-init.js`, `js/services/observations.js`, `js/services/journal.js`, `js/services/trades.js`, `js/services/candleChecklist.js`, `js/services/checklists.js`, `js/services/sequenceRules.js`, `js/services/stocks.js`)**:
  - Added `withOptimisticWrite()` in `js/firebase-init.js` and replaced server-blocking `.add()` calls with pre-allocated `ref.doc().set()` using client `firebase.firestore.Timestamp.now()` plus immediate in-memory state updates.
  - Prevents `"Saving..."` buttons and modals in Dashboard Observations, Journal Trades, Quick Strategy/Concept/Mistake creation, Trade Log, and Checklists from hanging indefinitely when offline or when Firestore enters `resource-exhausted` backoff.
- **Eliminate Runaway Firestore Write Quota Drain (`api/tvWebhook.js`, `vantage_candle_exporter.py`, `market_data_store.py`, `js/services/tvNotifications.js`)**:
  - Updated `vantage_candle_exporter.py` and `market_data_store.py` so cloud sync only pushes the latest 2 bars on a 5M candle boundary (every 5 minutes) instead of pushing 100 bars every 60 seconds (reducing writes from ~144,000/day to <300/day, well within Firebase Spark's 20,000/day limit).
  - Added server-side capping (`slice(-2)`), in-memory OHLC deduplication (`candleWriteCache`), and 30-minute cleanup throttling in `api/tvWebhook.js`.
  - Added in-memory expiration pre-check in `cleanPreviousDayTvNotifications()` (`js/services/tvNotifications.js`) to avoid unnecessary 60-second Firestore queries.

### v2.3.78 — 28 Oct 2026 — BSE SENSEX Levels Tab & End-to-End AI Copilot Integration
- **BSE SENSEX Asset Tab in Levels View (`index.html`, `js/ui/levels.js`, `sensex_interactive_chart.html`)**:
  - Added the `📊 SENSEX` asset selector button immediately next to `📉 NIFTY` in the Levels view with live badge counters and proximity alerts.
  - Built `sensex_interactive_chart.html` (Lightweight Charts 5M dashboard for `BSE:SENSEX`) with AI setup overlays (`AI_B1`, `AI_B2`, `AI_S1`, `AI_S2`), High R:R badges, Historical Briefings drawer, and Scorecard integration (`levelsScorecardHistory_SENSEX`).
  - Configured Sensex to strictly use the AI setup tags (`AI_B1`, `AI_B2`, `AI_S1`, `AI_S2`) and dynamic parameter thresholds synced from `config_sensex.txt` (`STRIKE_INTERVAL=100`, `SPREAD_WIDTH=200`, `LEVEL_PROXIMITY_MARGIN=50`, `PRICE_RENDER_DELTA=15`).
- **Live Price & Candle Serverless APIs (`api/livePrices.js`, `api/marketCandles.js`, `vercel.json`)**:
  - Extended `/api/livePrices` and `/api/marketCandles?symbol=SENSEX` (plus `/api/sensexCandles` rewrite) to stream real-time `BSE_INDEX|SENSEX` data from Upstox v2 with Yahoo Finance (`^BSESN`) fallback.
- **Desktop AI Copilot, Watchdog & Daily Market Bias (`Sensex Setup/*`, `Daily Market Bias/Sensex/*`, `sync_briefing_to_daily_plan.py`)**:
  - Added `config_sensex.txt` with descriptive documentation and automated client bridge exporting `window.rrConfig` and `window.assetParamsConfig` to `js/data/rr_config.js`.
  - Created `sensex_premarket_briefing.ps1` (09:16 AM full 7-section briefing), `sensex_intraday_briefing.ps1` (truncated tactical rest-run with 200-pt Next-Week option spreads), `sensex_watchdog.py` (15m intraday poller), `sensex_bias_engine.py`, `inject_sensex_bias.py`, and manual `.bat` launchers.

### v2.3.76 — 27 Oct 2026 — Gold Interactive Chart: Eliminate Missing Intraday Bars & Multi-Layer Local/Cloud Backfill
- **Cross-Origin Local Vantage MT5 Feed Bridge (gold_interactive_chart.html & cors_pwa_server.py)**:
  - Added a CORS + Chrome Private Network Access (Access-Control-Allow-Private-Network: true) local static server (cors_pwa_server.py) on 127.0.0.1:8080, supervised by master_server_daemon.py and health_watchdog.py.
  - Updated 
eloadCandlesScript() in gold_interactive_chart.html so that even when running inside the installed Desktop PWA (https://trading-journal-sandy-three.vercel.app), it probes http://127.0.0.1:8080/js/data/gold_candles.js and streams live 3-second Vantage MT5 XAUUSD bars directly from the laptop.
- **Vantage MT5 Continuous Exporter & Wake Backfill (antage_candle_exporter.py & master_server_daemon.py)**:
  - Integrated antage_candle_exporter.py into master_server_daemon.py so it starts automatically on laptop boot/wake and stays alive.
  - Detects sleep/wake gaps (> 10 mins) and immediately backfills 1,500 5M bars (~5.2 days) and 1,000 15M bars (~10.4 days) from Vantage MT5 into market_data.db and js/data/gold_candles.js.
- **Firestore Batch OHLC Sync (pi/tvWebhook.js, antage_candle_exporter.py, market_data_store.py)**:
  - Added ohlcOnly: true batch ingestion mode to /api/tvWebhook (normalizing IST-shifted local timestamps to true UTC epoch and committing candles5m and candles15m in a single Firestore batch without firing push notifications).
  - Both antage_candle_exporter.py and market_data_store.py (export_gold_candles_js) automatically push the latest 60 5M and 40 15M bars to Firestore gold_candles.
- **Cloud Gap Backfill & Anti-Stretch Candle Guard (gold_interactive_chart.html & pi/marketCandles.js)**:
  - Fixed loadRealGoldCandles() in gold_interactive_chart.html so /api/marketCandles?symbol=GOLD is always called whenever intermediate bars are missing between lastBaseTime and currentBarTime, instead of skipping backfill when /api/livePrices succeeds.
  - Prevented Step 4 from stretching a stale historical close (e.g. 14:15 close) as the open of a post-gap bar (17:45), eliminating artificial giant green/red candles after sleep gaps.
  - Upgraded /api/marketCandles.js (GOLD handler) to backfill any Firestore gaps (> 2 bars behind) using 5-day 5M/15M Yahoo GC=F bars dynamically basis-adjusted to live Swissquote XAU/USD Spot.


### v2.3.75 — 12 Oct 2026 — Bitcoin Copilot: Stale Plan Heartbeat & Trigger Engine Architecture
- **Stale Plan Watchdog Heartbeat (`config_btc.txt` & `btc_watchdog.py`)**:
  - Implemented configurable `MAX_STALE_HOURS` parameter (default: 4.0h) in `config_btc.txt` with full descriptive documentation.
  - Added an automated stale-plan heartbeat override in `btc_watchdog.py` that bypasses standard cooldowns to guarantee continuous 24/7 crypto markets never remain stale for > 4h.
  - Automatically handles catch-up tactical briefings when the laptop wakes up from overnight sleep/hibernation or reboot.
- **Active-Batch Level Exhaustion Filtering (`level_dedup_engine.py`)**:
  - Updated `check_level_exhaustion_trigger` to filter plan levels by the latest active batch timestamp instead of scanning all 24h rolling historical entries.
  - Prevents stale historical outer envelope levels from blocking valid real-time breakout/breakdown invalidation triggers.
- **Structural Invalidation Baseline Anchor Persistence (`level_dedup_engine.py`)**:
  - Resolved bug where continuous 24h assets without explicit `day_open` failed to commit their initial daily spot anchor when evaluated with `persist=False`.
  - Guarantees `btc_structural_state.json` anchors properly each day and tracks genuine $\ge \$1,000$ structural shifts.
- **Crypto-Native Session Trigger Windows (`config.py`)**:
  - Added 05:30 IST (Daily UTC Candle Open & Overnight Settlement) and 16:30 IST (London Midday / Pre-US Handover) to bridge overnight and mid-day gaps.

### v2.3.74 — 12 Oct 2026 — Fix SyntaxError in EUR/USD and S&P 500 Interactive Chart Loaders & Outcome Glow
- **Fix Data Loading Syntax Error (`eurusd_interactive_chart.html` & `sp500_interactive_chart.html`)**:
  - Corrected unclosed parentheses in the nested fallback ternary expression assigning `rawPlanArray` in `loadHistoricalData()`.
  - Resolved `Uncaught SyntaxError: Unexpected token ';'` preventing chart initialization and candle data rendering on live deployments.
- **Unified Level Card Outcome Glow (`.has-outcome`)**:
  - Added deep royal neon blue outcome glow styling across all interactive chart dashboards (`nifty`, `btc`, `gold`, `eurusd`, `sp500`) when a level is marked as worked or failed.

### v2.3.73 — 09 Oct 2026 — Agent Workflow Rule: No Hardcoding & Asset Configuration Invariant
  - Formalized the **No Hardcoding & Asset Configuration Rule** into the workspace agent instructions.
  - Prohibits hardcoding numeric thresholds, R:R baselines, multipliers, or magic constants in source code, client charts, or scripts.
  - Mandates storing asset parameters in dedicated, well-commented configuration files (`config_<asset>.txt`) in each asset's utility setup folder.
  - Mandates maintaining automated sync bridges (e.g., `rr_config.js`) so client web applications consume configuration dynamically.

### v2.3.72 — 09 Oct 2026 — Multi-Asset Configurable High R:R Baseline & Universal Chart Highlighting
- **Multi-Asset High R:R Config Architecture (`config_<asset>.txt`)**:
  - Established dedicated configuration files (`HIGH_RR_BASELINE=2.5`) across all asset directories in `C:\Nitish\ClaudeApps\Utilities`:
    - `Bitcoin Setup/config_btc.txt`
    - `Gold Setup v2/config_gold.txt`
    - `SP500 Setup/config_sp500.txt`
    - `EURUSD Setup/config_eurusd.txt`
    - `Nifty Predictions/config_nifty.txt` & `Nifty/config_nifty.txt`
  - Automated continuous synchronization via `sync_briefing_to_daily_plan.py` generating `trading-journal/js/data/rr_config.js`.
- **Universal Interactive Chart Visualization**:
  - Extended configurable High R:R detection (strictly evaluated on TP1) across all 5 asset interactive charts (`btc`, `gold`, `sp500`, `eurusd`, `nifty`).
  - Highlights qualifying setups with:
    - 3px chart price lines and axis star tags (`⭐ [Tag] 1:X.X`).
    - Side card header badges (`⭐ 1:X.X R:R`), gold left-border glow, and radiant target pills.
  - Added multi-tier resolution: URL param (`?min_rr=...`) → localStorage (`rr_baseline_<asset>`) → `window.rrConfig` → default `2.5`.

### v2.3.71 — 09 Oct 2026 — High R:R Visualization for BTC Interactive Chart
- **Interactive Chart High R:R Visualization (`btc_interactive_chart.html`)**:
  - Implemented automatic Risk:Reward ratio calculation (`getLevelRiskReward`) for all BTC tactical setups strictly evaluated against TP1 conservative targets.
  - Setups with **TP1 R:R $\ge 1:2.5$** are dynamically highlighted across the chart and side panel:
    - **TradingView Canvas Price Lines**: Enhanced line thickness (3px) and axis title label with star badge and exact R:R ratio (e.g. `⭐ [B1] 1:3.9` or `⭐ [KB4] 1:3.3`).
    - **Side Panel Cards**: Added prominent gold badge `⭐ 1:X.X`, amber gradient left-border glow, and gold-highlighted R:R target pill.
    - Preserved binary directional color coding (Green for Bullish, Red for Bearish) to maintain execution clarity.

### v2.3.70 — 07 Oct 2026 — SP500 & Gold Firestore Query Optimization & Fast Webhook Response
- **Firestore Read & Performance Optimization**:
  - Replaced collection-wide scans in `api/marketCandles.js` (SP500 & GOLD) and `api/sp500Ohlc.js` with document ID range queries (`SP500_5m_<cutoff>`), reducing document reads per request by over 95%.
  - Added Vercel Edge CDN response caching (`s-maxage=10`) on `api/marketCandles.js` to serve auto-refreshing chart queries directly from the edge cache without triggering Firestore reads.
- **Fast Webhook Authentication**:
  - Implemented an in-memory token cache (`tokenCache`) in `api/tvWebhook.js` to validate TradingView webhook tokens in sub-milliseconds without querying Firestore on every incoming alert.
- **Chart Loader Resilience**:
  - Increased SP500 interactive chart loader fetch timeouts from 4.5s to 12s to allow serverless function cold-starts to complete cleanly.

### v2.3.69 — 07 Oct 2026 — Highlight Right Observations & Trades Summary Pill in Journal Header
- **UI / UX Enhancement — Glowing Summary Pill**:
  - Upgraded the right-hand side `.journal-day-meta` summary pill with a dual emerald/blue luminous glass gradient (`rgba(16, 185, 129, 0.12)` to `rgba(59, 130, 246, 0.15)`), cyan border, and ambient glow.
  - Separated observation and trade counts into individually colored glowing badges: `💡 N Observations` in emerald (`#6ee7b7`) and `⚡ N Trades` in electric blue (`#93c5fd`).

### v2.3.68 — 07 Oct 2026 — Centered & Highlighted Date & Day Banner in Journal Header
- **UI / UX Enhancement — Centered Date & Day Pill**:
  - Restructured `.journal-calendar-bar` into a balanced 3-column grid layout (Navigation on left, Centered Date Highlight, Meta Counts on right).
  - Designed glowing gradient pill badge (`#2563eb` & `#7c3aed` tint with ambient cyan glow) for the active Date & Day display (e.g. `Today • Wednesday, 7 Oct 2026`).
  - Added responsive column collapse for smaller viewports while keeping the date centered.

### v2.3.67 — 07 Oct 2026 — Add Quick Strategy Creation & Fix Journal Grid CSS Selectors
- **Feature — On-The-Fly Strategy Creation**:
  - Added `+ New` button next to Strategy Tags dropdown in the Trade Modal.
  - Allows traders to instantly define a new Strategy identifier (e.g. `S1_ORB_Breakout`) and optional Google Doc link without navigating away.
  - Automatically persists the new strategy in Dashboard Firestore collection, populates the dropdown, and selects it for the trade.
- **Bug Fix — Journal Multi-Column Grid DOM Class Alignment**:
  - Resolved class mismatch where `#journal-obs-list` and `#journal-trades-list` had generic class `journal-list` instead of `journal-obs-list` and `journal-trades-list`.
  - Added both ID and class selectors (`#journal-obs-list, .journal-obs-list` and `#journal-trades-list, .journal-trades-list`) to guarantee grid layout applies cleanly across all viewports.
  - Observation cards now arrange in responsive multi-column note grid (`minmax(320px, 1fr)`) instead of stacking vertically full-width.

### v2.3.66 — 07 Oct 2026 — Redesign Journal UI to Responsive Multi-Column Grid with Prominent Trades
- **UI / UX Redesign — Journal Multi-Column Responsive Grid**:
  - Replaced stretched single-column layout with responsive multi-column CSS grid matching Dashboard density and polish.
  - **Compact Observations Grid**: Renders observations in `minmax(320px, 1fr)` note cards with integrated `💡 O1` pill badges, clean borders, and constrained chart thumbnails (`max-height: 240px; object-fit: cover`) completely eliminating black void padding.
  - **Prominent Large Trade Cards**: Gave trades a substantially larger visual footprint (`minmax(560px, 1fr)`) with an electric blue gradient card background, `⚡ Trade T1` glowing pill badges, execution timestamps, prominent bookmark stars, and responsive multi-chart galleries (`minmax(280px, 1fr)`).
  - **Refined Action Bar & Section Headers**: Upgraded top actions to compact glowing pill buttons (`💡 + New Observation`, `⚡ + New Trade`) and added sleek horizontal gradient divider lines with count badges for each section.

### v2.3.65 — 07 Oct 2026 — NIFTY Interactive Chart Deep-Linking & 14-Day Reflection Retention
- **Feature — Interactive Chart Deep-Linking**:
  - Added `🔗` copy icon to all briefing run pills in `nifty_interactive_chart.html`.
  - Generates full deep links (`?date=YYYY-MM-DD&ts=<timestamp>&briefing=<briefing_id>&summary=open`) that open the chart centered on the exact 5m candle, highlight the vertical line, auto-expand the Key Trading Levels summary panel, and activate the briefing cards.
  - Added historical date candle query support (`?date=YYYY-MM-DD`) and custom timestamp centering.
- **Data Retention — 14-Day Reflection History**:
  - Extended NIFTY retention window in `prune_daily_plan.py` from 24 hours to 14 days.
  - Updated level deduplication to preserve run-specific levels across multi-day sessions and increased summary cap to 80 items.

### v2.3.64 — 07 Oct 2026 — Fix TradingView Chart Image Previews in Journal Observations
- **Bug Fix — Journal Observation Link Preview Hydration**:
  - Restored full DOM hydration for `.link-preview-mount` elements in Journal tab observation wraps.
  - Automatically loads and renders TradingView snapshot images (`tradingview.com/x/...`), Google Drive embeds, Instagram, and YouTube previews while hiding raw anchor text once the thumbnail loads.
  - Wired up interactive lightbox clicking for observation images, star/bookmark toggling, copy-to-folder modal, Google Doc strategy viewer, and tile body expansion within the Journal tab.

### v2.3.63 — 07 Oct 2026 — Multi-Chart Links Support in Journal Trade Entries
- **Feature — Multiple Chart Links for Trades (T1)**:
  - Upgraded Trade Modal with multi-chart link adder supporting unlimited TradingView / chart snapshot URLs.
  - Added interactive list of added chart links with live thumbnails and quick-remove (`✕`) buttons.
  - Supports Enter key submission directly in the URL input field.
  - Updated day stream trade cards to display all linked charts with dedicated open buttons (`📈 Chart #1: ... ↗`) and inline embedded snapshot previews.
  - Preserved backward compatibility with legacy single `chartUrl` records.

### v2.3.62 — 07 Oct 2026 — Fix Dashboard Observation Modal Visibility & Journal Stream Date Isolation
- **Bug Fix — Dashboard Observation Modal DOM Trap Resolution**:
  - Restored missing closing `</div>` tag for `#view-aico-pilot` in `index.html`. Previously, the unclosed container caused `#obs-modal` and other modals to be rendered inside `#view-aico-pilot` (which has `display: none !important`), preventing the observation modal from opening on screen when clicking `+` or `✎ Edit`.
  - Added unique group names and direct chip-click selection listeners for the Entry Type radio chips in `createObsEntry` to ensure smooth multi-type selection.
- **Bug Fix — Journal Day Stream Isolation for Default Dashboard Entries**:
  - Refined observation filtering in `js/ui/journal.js` to strictly require `o.journalDate === state.selectedJournalDate`.
  - Standard dashboard entries (`entryType === 'default'`) without an explicit `journalDate` no longer bleed into the daily Journal stream.

### v2.3.61 — 07 Oct 2026 — Daily Realtime Trading Journal & Enhanced Dashboard Entry Classification
- **Major Feature — Daily Journal Tab**:
  - Added new dedicated "Journal" tab positioned directly before "Levels" in navigation (`Dashboard` → `Revision` → `Journal` → `Levels` ...).
  - Built calendar day parent selector defaulting to current date in IST (`Asia/Kolkata`) with previous/next day stepping, manual date picker, and "Today" quick-jump.
  - Divided each calendar day into dual streams: Observations ($O_1, O_2, \dots$) and Trades ($T_1, T_2, \dots$).
- **Feature — Trade Creation Workflow (T1)**:
  - Built dedicated Trade Modal equipped with a dark-mode native WYSIWYG text editor supporting Bold (`Ctrl+B`), Italic (`Ctrl+I`), Underline (`Ctrl+U`), Bullet lists, Numbered lists, and format clearing.
  - Full image support via file picker, drag & drop, and direct clipboard paste (`Ctrl+V`) with automatic compression.
  - Chart link input with live preview thumbnail and direct link navigation.
  - Multi-select tag support for Strategies ($S$), Concepts ($C$), and Mistakes ($M$) with inline on-the-fly creation for new Concepts and Mistakes directly into Dashboard.
  - Trade bookmark toggle (⭐) for quick flagging.
- **Enhancement — Dashboard Entry Modal Multi-Type Classification**:
  - Upgraded Dashboard New Entry modal with an interactive type selector: `Default`, `Strategy`, `Concept`, and `Mistakes`.
  - Non-default types inherit all standard observation capabilities (notes, links, images, tags, folders, priority) while expanding dedicated Identifier/Name input.
  - Added Google Doc Link field for Strategies with an in-app preview modal viewer (`#doc-viewer-modal`) and direct external doc access.
  - Updated card rendering with distinctive visual badges for Strategy, Concept, and Mistake items.
- **Service Worker, Module Exports & Versioning**:
  - Registered `css/journal.css`, `js/services/journal.js`, and `js/ui/journal.js` in `sw.js` and `generate-version.js`.
  - Corrected module import path for `openLightbox` in `js/ui/journal.js` from `../ui/common.js` and re-exported it from `js/utils/image.js`, resolving browser module startup syntax error.

### v2.3.60 — 07 Oct 2026 — Decouple Chart Refresh from Key Levels Toolbar & Smart Plan Update Detection
- **Bug Fix — Key Levels Toolbar Refresh Decoupling & Auto-Scroll Elimination**:
  - Implemented smart plan signature tracking (`lastRenderedPlanSignature`) across all 5 asset interactive charts (`nifty_interactive_chart.html`, `gold_interactive_chart.html`, `btc_interactive_chart.html`, `sp500_interactive_chart.html`, and `eurusd_interactive_chart.html`): periodic 15s candle refreshes strictly update chart telemetry and bypass toolbar re-renders, while brand-new summaries immediately trigger an in-place toolbar update without auto-scrolling.
  - Eliminated unwanted auto-scrolling side effects caused by `btn.scrollIntoView()` in `renderBriefingRunsPills()`, `levelsSection.scrollTop = 0` / `highlightCard(0)` in `selectBriefingRun()`, and `targetCard.scrollIntoView()` in `highlightCard()`.
  - All original logic has been preserved in explicit developer comment blocks for straightforward re-enabling or reversion if needed.

### v2.3.59 — 07 Oct 2026 — Disable Auto-Focus on Nearest Level Card in Key Trading Levels Summary
- **UI / UX — Interactive Charts Proximity Auto-Focus Disabled**:
  - Disabled automatic proximity auto-focus and highlighting (`nearest-proximity` glowing border and proximity badge display) on the card nearest to current market price in the Key Trading Levels Summary panel across all 5 asset interactive charts (`nifty_interactive_chart.html`, `gold_interactive_chart.html`, `btc_interactive_chart.html`, `sp500_interactive_chart.html`, and `eurusd_interactive_chart.html`).
  - Preserved the full auto-focus logic inside explicit comment blocks with instructions for straightforward re-enabling if desired.

### v2.3.58 — 05 Oct 2026 — PWA Service Worker Clean URL & Auto-Update Architecture Fix
- **Bug Fix — Service Worker Clean URL Bypass & Proactive Revalidation**:
  - Resolved cache-first lockup on Vercel clean URLs (`/btc_interactive_chart`, `/gold_interactive_chart`, etc.): `sw.js` previously only matched paths ending strictly with `.html`. On Vercel, requests to clean URLs caused `isAppShellFile` to evaluate to `false`, falling back to stale cache-first serving.
  - Added clean URL variants and `event.request.mode === 'navigate'` to `sw.js`, guaranteeing all page navigations and interactive chart loads execute network-first.
  - Injected proactive `reg.update()` triggers on `load` and `visibilitychange` across `index.html` and all 5 asset chart files (`btc_interactive_chart.html`, `gold_interactive_chart.html`, `eurusd_interactive_chart.html`, `sp500_interactive_chart.html`, and `nifty_interactive_chart.html`).

### v2.3.57 — 05 Oct 2026 — Replay Toolbar Vertical Repositioning Above Time Axis (All 5 Interactive Charts)
- **UI / UX — Replay Toolbar Elevation Above Time Axis**:
  - Relocated the floating candlestick replay toolbar (`⏪ Start`, `◀ Step`, `▶ Play`, `Step ▶`) from `bottom: 12px` to `bottom: 45px` across all 5 asset interactive charts (`btc_interactive_chart.html`, `gold_interactive_chart.html`, `eurusd_interactive_chart.html`, `sp500_interactive_chart.html`, and `nifty_interactive_chart.html`).
  - Completely unblocks the bottom time scale axis (timestamps, date markers, and crosshair time hover labels) on both desktop/laptop screens and mobile devices (Android PWA standalone mode).
  - Preserves full click/touch target ergonomics while floating seamlessly within the 15% bottom scale margin of the Lightweight Charts canvas.

### v2.3.56 — 05 Oct 2026 — Collapsible Action Plan Triggers Sidebar (Default Collapsed) Across All 5 Interactive Charts
- **Feature — Default Collapsed Sidebar & Full-Screen Candlestick Chart**:
  - Configured the right-hand Action Plan Triggers / Key Levels sidebar to be collapsed by default across all 5 asset interactive charts (`gold_interactive_chart.html`, `nifty_interactive_chart.html`, `btc_interactive_chart.html`, `eurusd_interactive_chart.html`, and `sp500_interactive_chart.html`).
  - Candlestick chart now opens full-width (`grid-template-columns: 1fr`) on initial page load, maximizing visible chart canvas area.
  - Added multi-access toggle controls: top navigation button (`📋 Triggers` / `📋 Levels`), chart toolbar toggle button adjacent to the candle Bar Close countdown badge, and a collapse (`✕`) button directly inside the section header.
  - Interactive auto-expand: Clicking any plotted price level line directly on the candlestick chart automatically expands the triggers sidebar and smoothly scrolls to the corresponding setup card.
  - Embedded `ResizeObserver` listener with programmatic resize triggers ensuring responsive chart reflow and flawless vertical line canvas alignment during layout transitions.

### v2.3.55 — 05 Oct 2026 — Generation Timestamp Prefix for Mobile Summary Push Notifications (All 5 Assets)
- **Feature — Timestamp Prefix on Mobile Summary Notifications**:
  - Enhanced mobile lock-screen & background push notifications so the body text starts with the exact generation timestamp: `HH:MM AM/PM <Asset> Summary synced` (e.g., `09:00 AM Gold Summary synced`, `07:30 AM BTC Summary synced`).
  - Standardized notification body across all 5 asset classes: **Nifty**, **Gold**, **BTC**, **SP500**, and **EURUSD**.
  - Engineered `extract_briefing_time_str()` in `Utilities/sync_briefing_to_daily_plan.py` parsing generation timestamps directly from markdown headers (`(07:30 AM IST ...)`), metadata blocks (`Generated: YYYY-MM-DD HH:MM:SS`), or filenames, with a zero-padded local time fallback (`%I:%M %p`).
  - Synchronized in-app browser notification dispatch in `js/ui/levels.js` to format notifications consistently with identical time prefixes.
  - Updated notification settings example and hint text in `index.html`.

### v2.3.54 — 05 Oct 2026 — EUR/USD AI Predictor, Interactive Live Chart & Telegram Controller Integration
- **New Feature — EUR/USD AI Predictor & Watchdog Engine**:
  - Engineered dedicated `EURUSD Setup` pipeline mirroring Gold and Bitcoin architecture under `Utilities/EURUSD Setup`.
  - Built `eurusd_copilot_main.py` executing multi-timeframe analysis (5M, 15M, 1H, 1D), Asian Range (ARH/ARL) sweep tracking, Fair Value Gap (FVG) detection, and DXY (`DX-Y.NYB`) / 10Y Yield (`^TNX`) intermarket telemetry.
  - Implemented `eurusd_watchdog.py` 15-minute polling daemon with Forex session trigger windows (11:30 AM, 01:30 PM, 06:00 PM, 09:30 PM IST), $\pm 15\text{ pips}$ level exhaustion detection, and $> 35\text{ pips}$ extreme delta override.
  - Created `eurusd_intraday_briefing.ps1` prompt wrapper invoking AGY CLI with Dual-Horizon (Swing + Intraday Action Setups `[E_B1]`, `[E_B2]`, `[E_S1]`, `[E_S2]`).
  - Added `prune_eurusd_daily_plan.py` and `Run_EURUSD_AI_Now.bat` manual trigger.
- **Interactive Live Chart (`eurusd_interactive_chart.html`)**:
  - Built full TradingView Lightweight Charts dashboard for EUR/USD with 5-decimal precision (`precision: 5`, `minMove: 0.00001`), pip delta calculations, and custom dark/cyan palette.
  - Sourced candlestick data via consolidated `/api/marketCandles?symbol=EURUSD` with local offline cache `js/data/eurusd_candles.js`.
  - Added interactive level cards, per-run scorecard isolation (`levelsScorecardHistory_EURUSD`), and sound/notification crossing alerts.
  - Connected `js/ui/levels.js` chart pop-out link to `eurusd_interactive_chart.html`.
  - **Pre-Market & Weekend Vertical Line Projection**: Fixed briefing line rendering where weekend/pre-market briefings with timestamps newer than historical candles failed to resolve `timeToCoordinate(time)`. Engineered dynamic `timeScale.logicalToCoordinate()` fallback allowing pre-session briefings (`01:00 AM`, `01:11 AM`) to project distinct interactive vertical lines with selection badges (`⭐ 01:11 AM (Live)` / `📌 01:00 AM`).
  - **EUR/USD Tag Extractor Fix**: Patched `extractTag()` to recognize `[E_S1]`/`[E_S2]` tags cleanly, removing spurious `[SP_S2]` fallback labels on bearish cards.
- **Trading Journal PWA Integration**:
  - Integrated `js/data/eurusd_daily_plan.js` and `js/data/eurusd_candles.js` data stores, registered in Service Worker (`sw.js`) and version generator (`generate-version.js`).
  - Added `💶 EUR/USD` asset button to `#view-levels` in `index.html` and wired full lifecycle in `js/ui/levels.js` (asset switching, cards, badges, real-time push alerts, 5-decimal precision formatting).
  - Added EUR/USD filtering and performance tracking in `accuracy.html` and integrated into `prediction_accuracy_db.py` and `evaluate_prediction_outcomes.py`.
  - Added live EUR/USD price feed to `api/livePrices.js` via Swissquote institutional BBO quotes and Yahoo Finance fallback.
- **Telegram Controller Integration**:
  - Registered `/run eurusd` in `telegram_controller/job_registry.py` and `controller.py`.
  - Added EUR/USD to `/run all` sequential pipeline and updated documentation.

### v2.3.53 — 01 Oct 2026 — Simplified Level Color Logic (B=Green, S=Red)
- **Bug Fix**: Previous regex-based color detection failed for tag formats like `[G_B1]`, `[SP_B1]`, `[B_B1]`, `[S_S1]` — only matched `[B1]`/`[KB1]`/`[S1]`/`[KS1]`. This caused Gold/SP500 levels to use wrong colors.
- **Fix**: Replaced all complex regex cascades with dead-simple logic: tag contains `B` → GREEN (buy), tag contains `S` → RED (sell). Works for ALL tag formats across all assets.
- Applied to all 4 charts: **BTC**, **Gold**, **SP500**, **Nifty**.

### v2.3.52 — 30 Sep 2026 — Fix Level Line Color Priority & Card Scroll Persistence (All Charts)
- **Bug Fix — Wrong Line Colors**: `[KS1]` and `[S2]` levels were rendering GREEN instead of RED because behavior text containing words like "Buy-Side", "Demand", "long" (in "long liquidation") matched the bullish keyword regex before the tag-based check could override. Root cause: tag regex and behavior keyword regex were OR'd together in a single `if`, so a behavior keyword match for "buy/demand/long" would force GREEN even when the tag clearly said `[KS...]` or `[S...]`.
- **Fix**: Split into a 4-tier priority cascade: (1) Tag = `[KB|B]` → GREEN, (2) Tag = `[KS|S]` → RED, (3) Behavior keywords (BUY/LONG/SUPPORT/DEMAND) → GREEN, (4) Behavior keywords (SELL/SHORT/RESISTANCE/SUPPLY) → RED. Tag always wins.
- **Bug Fix — Card Scroll Position Reset**: Cards section was jumping to top on every 15s auto-refresh because `innerHTML = ''` caused the scroll container to collapse before `scrollTop` could be restored.
- **Fix**: Added `requestAnimationFrame` callback to re-apply `scrollTop` after DOM reflow, ensuring scroll position survives across re-renders.
- Applied to all 4 charts: **BTC**, **Gold**, **SP500**, **Nifty**.

### v2.3.51 — 30 Sep 2026 — Scorecard Per-Briefing-Run Isolation (All Charts)
- **Bug Fix**: Scorecard Worked/Failed selections were bleeding across briefing runs. Marking S3 as "Worked" on the 01:02 PM run would persist when switching to the 01:30 PM run (and vice versa).
- **Root Cause**: `levelUniqueId` was `{asset}_{tag}_{price}` — no briefing run identifier. Same level appearing in multiple runs shared the same persistence key.
- **Fix**: Appended `anchorTimestamp` epoch seconds to `levelUniqueId` → now `{asset}_{tag}_{price}_{runEpoch}`, ensuring each briefing run maintains independent scorecard state.
- Applied consistently to all 4 charts: **Nifty**, **BTC**, **Gold**, **SP500**.

### v2.3.50 — 30 Sep 2026 — SP500 Vertical Lines Fix & Nifty Latest-Run Consistency
- **SP500 Interactive Chart — Missing Vertical Lines Fix**:
  - Root cause: `aiBriefingTimes[0]` was assumed to be the latest briefing run, but extraction order doesn't guarantee newest-first. This caused the chart to scroll/highlight the wrong briefing, hiding vertical lines from view.
  - Added `getLatestBriefingRun()` helper that finds the true latest run by timestamp comparison instead of array position.
  - Updated `extractAiBriefingTimes()` to sort results chronologically (`result.sort((a, b) => a.time - b.time)`).
  - Updated `renderVerticalLinesOverlay()`, `selectBriefingRun()`, `getActiveBriefingRun()`, initial bootstrap, and `reloadChartData()` scroll logic to all use `getLatestBriefingRun()`.
  - Improved `loadRealSp500Candles()` with `isLocal` detection, `limit=300` parameter, and direct Vercel cloud fallback when relative fetch fails.
  - Refreshed offline `sp500_candles.js` with 162 fresh candles (Sep 25–Sep 30).
- **Nifty Interactive Chart — Latest-Run Consistency**:
  - Applied same `getLatestBriefingRun()` helper pattern to Nifty chart.
  - Fixed `getActiveBriefingRun()` fallback from `aiBriefingTimes[0]` to `getLatestBriefingRun()`.
  - Deduplicated inline latest-run logic in `renderBriefingRunsPills()` to use the shared helper.

### v2.3.49 — 29 Sep 2026 — Bitcoin Interactive Chart Briefing Replay Mode (Option A)
- **Bottom Replay Controller Toolbar**:
  - Implemented a floating playback toolbar at the bottom center of the Bitcoin interactive chart featuring 4 dedicated buttons: `[ ⏪ Start ]`, `[ ◀ Step ]`, `[ ▶ Play / ⏸ Pause ]`, and `[ Step ▶ ]`.
  - Slices live/historical candle series starting from the selected or latest vertical AI briefing run, keeping levels, SMC cards, and scorecard anchored to that exact vertical run.
  - Supports candle-by-candle stepping and smooth real-time auto playback (800ms per bar) via `candleSeries.update()`.
  - Automatically preserves master candle history across live polling cycles and resets seamlessly when clicking `⚡ Snap to Live` or `⚡ Return to Latest`.

### v2.3.48 — 28 Sep 2026 — PWA Mobile Popup Popup State Persistence & Window.open Alignment
- **Reverted Overlay & Restored Popup Opening**:
  - Maintained `window.open` popup window and `_blank` tab opening behavior for Position Sizer and Interactive Charts as preferred.
  - Added pre-launch session state saving (`window.saveSessionState()`) prior to opening popups so active tabs, scroll position, and draft data are preserved when returning to the main PWA on mobile.

### v2.3.47.1 — 28 Sep 2026 — BTC Scorecard Tile Persistence Hotfix (data-level-id approach)
- **Root Cause Fixed**: `updateCardOutcomeUI(idx, status)` was looking up DOM elements by fragile idx-position IDs (`btn-worked-btc-0`, `status-pill-btc-0`). After price-sort reshuffled card positions, the idx no longer reliably mapped to the same level, causing tile selection UI to reset on every re-render.
- **Fix**: Replaced all idx-based DOM element ID lookups with `data-level-id="${levelUniqueId}"` and `data-pill="${levelUniqueId}"` attribute selectors on every card, pill, and outcome button. `updateCardOutcomeUI(levelId, status)` now uses `document.querySelector('[data-level-id="btc_KB1_84979"]')` for 100% stable identity across re-renders regardless of sort order changes.

### v2.3.47 — 28 Sep 2026 — Bitcoin Interactive Chart Card Sorting, Action Colors, Scroll Lock & Scorecard Persistence
- **Trigger Price Card Sorting (BTC Chart)**:
  - Sorted side cards in `renderLevelsAndCards()` by numeric trigger price in descending order (highest price first at top of list), matching the top-to-bottom layout of the chart's vertical Y-axis.
- **Enforced Setup Action Colors (BTC Chart)**:
  - Ensured `[KS1]`, `[KS2]`, `[S1]`, `[S2]` and all Sell/Short action setups strictly render as Bearish (Red `#f43f5e`), and `[KB1]`, `[KB2]`, `[B1]`, `[B2]` and Buy/Long action setups strictly render as Bullish (Green `#10b981`), replacing stale fallback biases.
- **Cards Panel Scroll Position Preservation**:
  - Saved `levelsSection.scrollTop` prior to clearing and re-rendering DOM cards in `renderLevelsAndCards()`, restoring user scroll position during automatic live candle updates.
- **Scorecard Level Unique ID Normalization**:
  - Standardized `levelUniqueId` generation by stripping non-alphanumeric characters from price strings (`replace(/[^0-9.]/g, '')`) and normalizing tags, adding key lookup fallback in `getSavedOutcome()` so tile selection states (`Worked` / `Failed`) persist across live price re-renders.

### v2.3.46 — 27 Sep 2026 — S&P 500 Vertical Line Snapping, Right Panel Synchronization & Resilient Offline Caching
- **Vertical Line Snapping & Initial Session Visibility (S&P 500)**:
  - Fixed initial viewport range calculation so that Friday's 06:05 PM pre-market briefing vertical line (snapped to the 7:00 PM session open bar #312) is immediately visible on screen. Previously, the chart auto-zoomed strictly into the last 35 bars (10:30 PM–01:30 AM), leaving bar #312 43 bars off-screen to the left and giving the impression that vertical lines were missing.
  - Dynamically centers the viewport to frame from the active briefing anchor candle (`fromIdx = Math.max(0, latestBriefingIdx - 6)`) all the way to the latest session close (`totalBars + 8`).
- **Vertical Line Click & Right-Side Levels Panel Synchronization (S&P 500 & NIFTY)**:
  - Fixed vertical line hit testing by combining generous pixel coordinate proximity (±24px), candle time proximity (within 3 bars / 15 minutes), and top session badge bounds (±8px).
  - Added a direct touch/click listener on the chart container to support mobile taps and Android PWA environments.
  - When clicking a vertical dashed line or timeline pill, the right-side levels panel now automatically scrolls to the top, scrolls into viewport on mobile/narrow screens (<= 900px), triggers an accent pulse animation (`.panel-briefing-highlight`), and automatically highlights the top setup card (`card-sp500-0`).
- **Fixed Timestamp Matching & Level Sync Deserialization**:
  - Removed erroneous `+ (IST_OFFSET_SEC * 1000)` addition in `getSp500KeyLevels()` that was corrupting timestamp matching and desyncing level cards when switching between briefings separated by multiple hours.
- **Resilient Offline Cache & Network-First Candle Fallback (`sw.js`)**:
  - Added `./js/data/sp500_candles.js`, `./js/data/nifty_candles.js`, and `./js/data/gold_candles.js` to `ASSETS` in `sw.js`.
  - Removed candle and daily plan stores from the Service Worker bypass list, routing them through Network-First with Cache fallback.
  - Added `reloadCandlesScript()` with 2.5s timeout, added 2.5s timeout to `reloadPlanDataScript()`, and wrapped `/api/marketCandles` and `/api/sp500Ohlc` in 3.5s `AbortController` timeouts to prevent network stalls and blank initial screens.

### v2.3.45 — 26 Sep 2026 — S&P 500 Pre-Market Briefing Snapping, Vertical Line Rendering & Multi-Day Level Sync
- **Pre-Market AI Briefing Snapping (S&P 500 & NIFTY)**:
  - Fixed pre-market briefing snapping in `extractAiBriefingTimes()`: pre-market plans generated before US cash market open (e.g. 06:05 PM IST vs 19:00 IST open) previously exceeded the strict 30-minute threshold (`diff <= 1800`), resulting in orphaned timestamps that returned `null` from `timeToCoordinate()`.
  - Expanded snapping tolerance up to 4 hours (`diff <= 14400`) to accurately latch pre-market briefings to the session's opening candle (`1790343000`), restoring vertical dashed lines and top session badges (`⭐ 06:05 PM (Live)`).
- **Decoupled Horizontal Zoom from "Fit All Levels" Toggle**:
  - Removed `chartInstance.timeScale().fitContent()` from the `fitAllLevels` button listener and auto-refresh loop. "Fit All Levels" now purely controls the Y-axis price scale autoscale expansion without horizontally compressing 5 days of multi-day candle history onto a single screen.
- **Synchronized Viewport & Level Cards on Historical Briefing Selection**:
  - Enhanced `selectBriefingRun()` and `reloadChartData()` to lock the visible candle window to the selected briefing's candle index (`{ from: idx - 12, to: idx + 35 }`), ensuring levels and cards stay 100% in sync with the corresponding trading session.
  - Selecting "Return to Latest" now smoothly restores the viewport to the active session without retaining historical offsets.
  - Proximity calculations now evaluate candle close against the active plan's timestamp rather than distant weekend closing prices.

### v2.3.44 — 26 Sep 2026 — Fix Historical Briefing Vertical Line Selection & Card Rendering (NIFTY & S&P 500)
- **Resolved Fatal `IST_OFFSET_SEC` ReferenceError**:
  - Fixed an unhandled `ReferenceError: IST_OFFSET_SEC is not defined` in `nifty_interactive_chart.html` and `sp500_interactive_chart.html` inside `getLatestDailyPlanLevels` and `getConfirmationPriceAction`.
  - When users clicked a vertical dashed briefing line on the chart canvas or a timeline pill, this error halted JavaScript execution before level cards could be generated, leaving the right-side levels panel blank.
  - Declared `const IST_OFFSET_SEC = 19800;` globally in both interactive chart dashboards.
- **Null Safety Guard for Price Lines**:
  - Added strict null guards for `candleSeries` when removing or creating horizontal price lines in `renderLevelsAndCards()`, preventing runtime exceptions if series are resetting.
- **Fixed Briefing Timeline Pills Order & (Live) Pill Accuracy**:
  - Corrected reverse ordering in `renderBriefingRunsPills()`, which previously marked the oldest historical briefing (Sep 24 01:34 PM) as `⚡ (Live)` instead of the newest active trading run.
  - Dynamically computes the maximum timestamp to identify the true latest run, and renders runs in proper left-to-right chronological order.

### v2.3.43 — 26 Sep 2026 — Market-Closed Candle Persistence & Multi-Day Fallback (NIFTY & S&P 500)
- **NIFTY 50 Market-Closed Lookback & Dynamic Session Resolution**:
  - Fixed `/api/marketCandles.js` NIFTY handler which previously defaulted to `today` and strictly filtered by today's date, causing weekend and holiday queries to discard Upstox previous session candles and return `DATA UNAVAILABLE`.
  - Added an automated 5-day historical lookback window (`Upstox historical 1-minute feed`) to bridge over weekends and multi-day exchange holidays.
  - Automatically identifies the latest completed trading session date (e.g. Sep 25) when market is closed and returns all 75 5-minute session bars with Unix timestamps for Lightweight Charts.
- **S&P 500 5-Day Weekend Window & Fallback Expansion**:
  - Expanded the Firestore and client cutoff window from 24 hours to 5 days, preventing Friday US close candles from being discarded on weekends.
  - Updated Yahoo Finance fallback query to `range=5d` so weekend requests receive complete market session histories rather than empty datasets.
- **Static Candle Stores & Offline Support (`nifty_candles.js` & `sp500_candles.js`)**:
  - Generated pre-aggregated 5M candle files in `js/data/` for NIFTY and S&P 500 (matching Gold's canopy architecture) for instant offline and weekend rendering.
  - Updated `sw.js` precache assets and cache bypass rules to include both new candle stores.
- **UI Status Badge & Plan Alignment**:
  - Updated feed status badges on both chart dashboards (`nifty_interactive_chart.html`, `sp500_interactive_chart.html`) to display `🔒 MARKET CLOSED (Session: Sep 25)` instead of an erroneous `⚠️ DATA UNAVAILABLE` when viewing historical session data outside market hours.

### v2.3.42 — 26 Sep 2026 — Universal Historical Briefing Level Extraction via Client-Side Markdown Parser (Gold, S&P 500, NIFTY)
- **Universal Multi-Asset Markdown Parsers**: Extended the client-side markdown briefing parsing architecture from Bitcoin across all remaining assets:
  - **Gold (`parseGoldLevelsFromMarkdown` in `gold_interactive_chart.html`)**: Extracts all tactical action plan setups (`[G_B1]`, `[G_B2]`, `[G_S1]`, `[G_S2]`) directly from `window.goldDailyPlanSummary` briefing texts.
  - **S&P 500 (`parseSp500LevelsFromMarkdown` in `sp500_interactive_chart.html`)**: Extracts all 10 structural and action setups (`[SP_KB1]`–`[SP_KB4]`, `[SP_KS1]`–`[SP_KS2]`, `[SP_B1]`–`[SP_B2]`, `[SP_S1]`–`[SP_S2]`) directly from `window.sp500DailyPlanSummary`.
  - **NIFTY (`parseNiftyLevelsFromMarkdown` in `nifty_interactive_chart.html`)**: Extracts all intraday tactical setups (`[B1]`, `[B2]`, `[S1]`, `[S2]`) directly from `window.dailyPlanSummary` bullet-point and table formats.
- **Complete Historical Briefing Level Restoration**: Completely resolves the issue where global cross-run price deduplication in backend data files (`{asset}_daily_plan.js`) stripped persistent levels from older runs. Selecting any historical vertical briefing line or filter pill restores all levels, confirmation price action, and targets on both the chart canvas and right-panel cards.
- **Zero Backend Scripts Touched**: Preserves existing `prune_daily_plan.py` and copilot python scripts with zero modifications.

### v2.3.41 — 26 Sep 2026 — Interactive Charts & Sync Pipeline: Gold TP, SL, and Risk:Reward (R:R) Parsing Alignment
- **Gold R:R Parser & Multi-Target Resolution**: Fixed a calculation distortion in `formatRiskRewardPill` where the regex erroneously matched the digit `1` from label prefixes like `**TP1:**` as the target price (\$1.00), yielding distorted single ratios like `R:R 1:659.2`. Hardened `formatRiskRewardPill` across all interactive charts (`gold_interactive_chart.html`, `btc_interactive_chart.html`, `nifty_interactive_chart.html`, `sp500_interactive_chart.html`) to cleanly strip `TP\d*` labels, markdown bold asterisks, and split across `<br>`, `\n`, `/`, or `|`.
- **Card Target Layout Alignment (`formatTpDisplay` & `formatSlDisplay`)**: Cleaned up the raw markdown and HTML breaks in Gold level cards, displaying clean slash-separated target prices (`$4,295.74 / $4,302.00 / $4,308.00`) and structured multi-target R:R pills (`TP1: 1:1.7`, `TP2: 1:2.6`, `TP3: 1:3.5`) matching Bitcoin's clean visual presentation.
- **Upstream Sync Standardization (`sync_briefing_to_daily_plan.py`)**: Updated target extraction in the Python sync utility to join multiple target prices cleanly with ` / ` rather than raw `<br>` tags and bold labels.

### v2.3.40 — 26 Sep 2026 — Bitcoin Interactive Chart: Full Historical Briefing Level Extraction via Markdown Parser
- **Client-Side Markdown Table Parser (`parseBtcLevelsFromMarkdown`)**: Implemented client-side extraction of all 10 setup levels (`[KB1]`–`[KB4]`, `[KS1]`–`[KS2]`, `[B1]`–`[B2]`, `[S1]`–`[S2]`) directly from `window.btcDailyPlanSummary` briefing markdown texts. Solves the issue where global cross-run price deduplication in `btcDailyPlanData` left older briefings (e.g. 08:14 AM and 01:35 PM) with missing levels.
- **Zero Backend Disruption**: Fully resolves historical level display client-side without altering backend Python deduplication logic or daily plan pruning scripts.
- **Dynamic Level & Scorecard Synchronization**: Selecting any historical briefing run (via top pills or chart canvas vertical lines) extracts that run's complete set of key levels, target prices, stop losses, and confirmation price action logic, rendering all corresponding horizontal lines and side cards with independent scorecard tracking.

### v2.3.39 — 26 Sep 2026 — Interactive Charts: Minimal Scrollable Briefing Header & Vertical R:R Layout
- **Dedicated Minimal Briefing Header Box**: Unified the Plan Raised timestamp badge, "⚡ Return to Latest" action, and briefing run selection pills into a compact `.briefing-header-box` (`flex-shrink: 0;`) across all 4 asset charts (`btc_interactive_chart.html`, `gold_interactive_chart.html`, `nifty_interactive_chart.html`, `sp500_interactive_chart.html`). Prevents vertical compression and clipping when scrolling level cards.
- **Enhanced Horizontal Runs Scroll**: Provided smooth, touch-friendly horizontal scrollbar styling with automatic `scrollIntoView()` whenever a historical briefing is selected from canvas vertical lines or pills.
- **Vertical Auto-Adjusting R:R Section**: Restructured `.card-targets` and `.rr-pill` from an overflowing horizontal single line to an adaptive vertical stacked column (`TP1: 1:x`, `TP2: 1:y`, `TP3: 1:z`). Eliminates horizontal overflow past the card boundary while preserving symmetric alignment with the entry/SL target columns.

### v2.3.38 — 26 Sep 2026 — Interactive Charts: Dynamic Risk:Reward (R:R) per Target Price (TP)
- **Dynamic Risk:Reward Calculation per TP**: Replaced the live spot price distance/points column inside setup card target rows with dynamic Risk:Reward ratio calculations (`formatRiskRewardPill`) across all 4 interactive charts (`btc_interactive_chart.html`, `gold_interactive_chart.html`, `nifty_interactive_chart.html`, `sp500_interactive_chart.html`).
- **Multi-Target Precision**: Parses entry, stop-loss, and one or more target prices separated by `/` or `|` (e.g. `TP1: 1:1.5 | TP2: 1:2.8` or `R:R 1:1.5`), computing $\text{Reward} / \text{Risk}$ independently for each target level.
- **Proximity Tick Decoupling**: Updated `updateProximityAndAutoSelect()` so that live candle/spot ticks calculate nearest levels and proximity badges without overwriting the static setup R:R pill.

### v2.3.37 — 26 Sep 2026 — Interactive Charts: Historical Briefing Selection, Multi-Asset Right-Panel Level Sync, & Scorecard Integration
- **Universal Historical Briefing Vertical Line & Badge Selection**: Implemented interactive AI briefing run selection across all four interactive chart dashboards (`btc_interactive_chart.html`, `gold_interactive_chart.html`, `nifty_interactive_chart.html`, `sp500_interactive_chart.html`). Users can click any vertical dashed briefing line or top badge on the canvas, or click the horizontal filter pills bar (`#briefing-runs-pills`) in the levels panel.
- **Bi-Directional Chart & Right-Panel Level Sync**: Selecting any historical briefing run (e.g., 06:46 AM, 08:14 AM, 10:34 AM, etc.) immediately:
  1. Dynamically swaps chart horizontal price lines and candle marker arrows to match that exact run's trigger levels, highlighting the selected vertical marker with glowing theme colors.
  2. Synchronizes right-side cards with full entry confirmation price action extracted directly from that specific briefing run.
  3. Preserves independent EOD scorecard evaluation (`Worked`, `Failed`, `Reset`) per level and run in `localStorage`.
  4. Displays a one-click "⚡ Return to Latest" button to immediately snap back to the live active trading plan.
- **Zoom Position Retention & Universal Snap to Live**: Standardized zoom position retention across background auto-refresh cycles and ensured the "🎯 Snap to Live" button operates uniformly across BTC, Gold, NIFTY, and S&P 500 interactive charts.

### v2.3.36 — 25 Sep 2026 — Fix Repeat Summary Push Notification on Mobile App Open
- **Decoupled Visual Tab Badge from Push Notification Dispatch**: Separated `levels_last_seen_sig` (visual unread indicator on asset tab button) from push notification dispatch tracking (`levels_last_notified_sig` and `levels_last_notified_id`). Previously, inactive asset tabs intentionally left `levels_last_seen_sig` unchanged to retain the unread badge, but because notification triggering checked `lastSeenSig !== currentSig` and relied solely on an ephemeral DOM class check `!btn.classList.contains('btn-tab-updated')`, every app launch on mobile created fresh DOM elements and fired duplicate push notifications and market bell sounds for previously added summaries (e.g. summaries from 6:00 PM).
- **Startup Notification Guard**: Introduced an `isInitialLevelsLoad` state guard so that launching or reloading the app never triggers push notifications or chimes for existing data. Initial boot primes notification tracking signatures immediately.
- **Strict Deduplication & Stale Summary Safeguard**: Persistent notification tracking prevents identical summary IDs or data signatures from notifying multiple times. Added a 3-hour summary age limit to ensure historical briefings never trigger push alerts.
- **Deterministic Notification Tags**: Updated notification tags from `summary-push-${asset}-${Date.now()}` to deterministic `summary-push-${asset}-${summaryId}` so the OS notification shade deduplicates any redundant triggers instead of stacking duplicate alerts.

### v2.3.35 — 25 Sep 2026 — NIFTY Interactive Chart Candle Fix
- **Fixed Duplicate `let isInitialLoad` Declaration**: Removed duplicate `let isInitialLoad = true;` at line 814 (first declared at line 672) in `nifty_interactive_chart.html`. The duplicate `let` in the same scope caused a `SyntaxError` that **killed the entire `<script>` block**, preventing chart initialization, candle fetching, and all interactive features from executing. The chart appeared blank with no candle data despite the API returning valid data.

### v2.3.34 — 08 Sep 2026 — Unified Level Exhaustion & Incremental Structural Shift Architecture Across All Assets
- **Cooldown Bypass for Priority Triggers**: Both **Level Exhaustion** (live spot/candle close breaches active plan boundaries) and **Incremental Structural Shift** (price moves $\ge$ threshold from previous triggered spot) are restored as priority events that **ALWAYS BYPASS COOLDOWN** across all 4 assets (NIFTY, BTC, Gold, S&P 500).
- **Standardized Multi-Asset Level Exhaustion Engine**: Restored `check_level_exhaustion_trigger` in `level_dedup_engine.py` for all assets, comparing live spot price / candle close against active `{asset}_daily_plan.js` boundaries (`level_high` & `level_low`). Once breached, cooldown is bypassed to re-calculate levels; the newly generated plan pushes expanded target levels to `{asset}_daily_plan.js`, automatically silencing subsequent 15m watchdog runs.
- **Universal Incremental Structural Shift Engine**: Applied `check_incremental_structural_trigger` across all 4 assets with dedicated thresholds (Nifty: 80 pts, BTC: 500 pts, Gold: $15, S&P 500: 30 pts), persisting `{asset}_structural_state.json` to trigger immediately when an additional shift occurs.

### v2.3.33 — 07 Sep 2026 — Multi-Asset Watchdog Trigger Overhaul (BTC, Gold, S&P 500, NIFTY)
- **Eliminated Static Day High/Low Trigger Bug**: Completely removed flawed `day_high >= extreme_high` and `day_low <= extreme_low` checks across `btc_watchdog.py` and `gold_watchdog.py` that previously caused endless 15-minute re-calibration loops when session wicks hit outer plan boundaries.
- **Dynamic 15M Window & Range Memory**: Restructured all 4 asset watchdogs (BTC, Gold, S&P 500, NIFTY) to evaluate live spot / candle close against active mapped plan boundaries (`level_high` & `level_low`). Once a breach triggers an update, the new plan establishes expanded target boundaries, automatically silencing subsequent 15m watchdog scans while price trades within the updated range.
- **Enforced Cooldown Security**: Ensured stateful level breach evaluation is strictly guarded under non-cooldown states across all watchdogs.

### v2.3.33 — 17 Sep 2026 — Market Summary Header Sequence & Badge Streamlining
- **Streamlined Card Header**: Removed redundant purple source badge (`AI INTRADAY BRIEFING`) from summary card headers in `levels.js`.
- **Reordered Title Sequence**: Updated summary card header text sequence to `[Time, Date] : [Trigger Reason] : [Level / Spot]` (e.g. `03:46 PM ,Sep 17 : Scheduled 03:45 PM Update... : 23270.6`) across both `renderSummary()` and `formatCompactPaneHeader()` in `js/ui/levels.js`.

### v2.3.32 — 07 Sep 2026 — NIFTY Watchdog Market Session Guard & Incremental Structural Trigger Fix
- **Indian Market Session Guard**: Implemented strict market session time filtering (`09:15 AM - 03:30 PM IST`, Mon-Fri) in `nifty_copilot.py` for live intraday trigger evaluation (OI Traps, SMC Liquidity Sweeps, Structural Invalidations, Volume Anomalies), completely preventing redundant post-market watchdog runs after market close (03:30 PM).
- **Incremental Structural Invalidation Logic**: Upgraded the static `abs(spot - day_open) > 80` trigger into a dynamic, stateful incremental step trigger. The Watchdog now fires on the first >80 pt shift from Day Open, and only re-triggers if spot price shifts an additional 80+ points (+160 pt, +240 pt total shift) relative to the previously triggered briefing spot level.
- **Scheduled EOD Summary Preservation**: Maintained exact execution capability for scheduled daily time triggers (10:30 AM, 01:30 PM, 03:45 PM EOD close briefing).

### v2.3.31 — 05 Sep 2026 — Structured JSON Summary Architecture & 24H Rolling Window Fix
- **Structured JSON Summary Metadata**: Migrated summary entries from unstructured Markdown blobs to structured JSON objects containing explicit metadata tags (`id`, `timestamp`, `timeDisplay`, `spot`, `trigger`, `source`, `text`).
- **Eliminated False Deduplication Bug**: Completely removed flawed `txt[:120]` slice comparisons across `prune_daily_plan.py`, `sp500_copilot_main.py`, `btc_copilot_main.py`, and `sync_briefing_to_daily_plan.py` that previously collapsed intraday runs sharing identical title banners into a single entry.
- **Robust 24-Hour Rolling Window**: Enabled deterministic timestamp evaluation via ISO timestamps and multi-format date parsers, ensuring all distinct intraday tactical briefings from the past 24 hours are preserved.
- **Bot Junk Filtering**: Automatically filters out conversational boilerplate strings (e.g. "How can I help you today?") from summary arrays.
- **UI Performance & Clarity (`levels.js`)**: Updated `renderSummary()` in `levels.js` to sort by ISO timestamps and format card titles directly from structured tags (`spot`, `timeDisplay`, `trigger`), eliminating redundant client-side regex parsing while maintaining full backward-compatibility.

- **Live AI Bitcoin Tactical Recalibration**: Recalculated BTC/USD levels, extreme outer target exhaustion shelf ($78,902.04), 15M Bullish Demand FVG & 9 EMA shelf ($78,569.65–$78,777.12), high-momentum breakout trigger (> $78,982.00), Day High false breakout sweep rejection ($78,950.00–$78,982.00), and breakdown cascade trigger (< $78,569.65) following the explosive upside expansion past the previous extreme outer target ($78,515.00) to a new Day High at $78,902.04.
- **Daily Plan Sync**: Appended `[19:15]` AI levels to `window.btcDailyPlanData` and new tactical summary to `window.btcDailyPlanSummary` in `daily_plan.js` and `btc_daily_plan.js`.

### vNext — 03 Sep 2026 — Gold (XAU/USD) Intraday Tactical Update (07:15 PM IST)
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD levels, post-exhaustion wick chop zone ($4,462.00–$4,476.00), 15M Bullish Demand Shelf & FVG retest ($4,455.00–$4,465.00), high-momentum short-covering reclaim trigger (> $4,482.00), Day High exhaustion wick sweep rejection ($4,535.00–$4,543.70), and breakout expansion trigger (> $4,545.00) following the explosive surge to Day High ($4,543.70) and -$75.09 exhaustion wick retracement to spot $4,468.61 during London/NY session overlap.
- **Daily Plan & Mentorship Sync**: Appended `[19:15]` AI levels to `window.goldDailyPlanData` and new tactical summary to `window.goldDailyPlanSummary` in `daily_plan.js` / `gold_daily_plan.js` and synced the SMC breakdown in `Gold Setup v2/Gold_Learn.md`.

### vNext — Visual Chart Map Pop-up Price Axis Truncation Fix
- **Visual Chart Map Price Axis Layout Fix**: Resolved left-side truncation of price levels when maximizing the Visual Chart Map panel or viewing it in pop-up mode. Re-engineered `#visual-chart-area` geometry by shifting the vertical price line to `left: 85px` and placing price tick labels in positive coordinate space (`left: 5px; width: 75px; text-align: right; white-space: nowrap;`), preventing `overflow-y: auto` scroll containers from clipping negative coordinate offsets.

### vNext — 03 Sep 2026 — Gold (XAU/USD) Intraday Tactical Update (01:30 PM IST)
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD levels, London Open chop zone ($4,424.00–$4,434.00), Asian Low SSL sweep reversal & SFP demand shelf ($4,415.00–$4,420.00), high-momentum short-covering squeeze trigger (> $4,436.00), and Day High breakout expansion trigger (> $4,490.00) following the Asian range expansion ($4,418.30–$4,486.00) and London open liquidity sweep to spot $4,429.25.
- **Daily Plan & Mentorship Sync**: Appended updated AI-sourced Gold levels and comprehensive summary to `daily_plan.js` / `gold_daily_plan.js` and synced the SMC breakdown in `Gold Setup v2/Gold_Learn.md`.

### vNext — 03 Sep 2026 — NIFTY 50 Intraday Tactical Update (10:30 AM IST)
- **NIFTY Live Recalibration**: Recalculated live intraday compression / no-trade chop zone (23,965.00–24,005.00 Spot) around the 24,000 ATM straddle wall, upside short-covering squeeze trigger (> 24,025.40 Spot), and downside breakdown trigger (< 23,955.35 Spot) amidst Sensex Expiry theta decay and India VIX dropping -4.23%.
- **Daily Plan & Mentorship Sync**: Appended `[10:30]` AI levels to `window.dailyPlanData` and new tactical summary to `window.dailyPlanSummary` in `nifty_daily_plan.js` and `daily_plan.js`, and synced the SMC breakdown in `Utilities/Nifty_Learn.md`.

### vNext — Audio Notification for Tab Updates
- **Market Bell Alert**: Added a subtle, synthesized double market bell sound (using Web Audio API) that plays automatically when a background/inactive asset tab receives new market summary updates, complementing the existing visual tab glow.

### v2.1.9 — Gold (XAU/USD) Intraday Tactical Update (10:00 PM IST)
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD levels, London Close chop zone ($4,362.00–$4,375.00), 15M Bullish Displacement FVG demand retest ($4,358.00–$4,365.00), high-momentum short-covering squeeze trigger (> $4,385.00), and breakdown cascade trigger (< $4,355.00) following the $76 London Close retracement from Day High ($4,444.40) to spot $4,368.41.
- **Daily Plan & Mentorship Sync**: Appended updated AI-sourced Gold levels and comprehensive summary to `daily_plan.js` / `gold_daily_plan.js` and synced the SMC breakdown in `Gold Setup v2/Gold_Learn.md`.

### v2.1.8 — Gold (XAU/USD) Intraday Tactical Update (07:39 PM IST)
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD levels, chop zone ($4,390.00–$4,405.00), high-momentum Day High breakout trigger (> $4,435.00), demand shelf pullback absorption long ($4,385.00–$4,392.00), and false breakout rejection short ($4,433.50–$4,442.00) following the explosive +$104.30 V-reversal from Day Low ($4,329.20) to Day High ($4,433.50) into active London/NY overlap (spot $4,396.18).
- **Daily Plan & Mentorship Sync**: Appended updated AI-sourced Gold levels and comprehensive summary to `daily_plan.js` and synced the SMC breakdown in `Gold Setup v2/Gold_Learn.md`.

### v2.1.7 — TV Chart NIFTY Symbol Patch
- **TradingView Symbol Patch**: Updated the NIFTY 50 symbol on the TV widget from `NSE:NIFTY` to strictly `NIFTY` to prevent widget access restrictions.

### v2.1.6 — Visual Chart Map UI Fix
- **Highlighted Levels Auto-Expand**: Fixed a UI issue in the Visual Chart Map where highlighted/active levels could appear collapsed. Highlighted annotations now automatically expand and cannot be collapsed by accidental clicks, ensuring critical live context is always visible.

### v2.1.5 — TV Chart Symbol Fix
- **TradingView Symbol Patch**: Replaced restricted S&P 500 index symbol (`SP:SPX`) with the real-time CFD alternative (`VANTAGE:SP500`) to resolve the "symbol only available on TradingView" widget error.

### v2.1.4 — Levels Tab UI Enhancement
- **TradingView Advanced Chart Integration**: Added a collapsible, dynamic TradingView Advanced Chart to the Levels tab. Features auto-syncing symbols (NIFTY, GOLD, BTC, SP500) based on the active tab, default 5m timeframe, Volume, and EMA 9 indicators. Positioned responsively for desktop and mobile layouts.

### v2.1.3 — NIFTY 50 Intraday Tactical Update (03:45 PM IST)
- **Live AI Nifty Tactical Recalibration**: Recalculated Nifty spot levels, chop zone (23,885.00–23,915.00), high-momentum squeeze trigger (> 23,915.00), and breakdown continuation triggers (< 23,880.00 / < 23,786.80) following the end-of-day +127-point recovery to close at the exact Day High (spot 23,914.45) above 15M ORB High (23,882.95).
- **Daily Plan & Mentorship Sync**: Appended updated AI-sourced Nifty levels and comprehensive tactical summary to `daily_plan.js` and synced the SMC breakdown in `Utilities/Nifty_Learn.md`.

### v2.1.2 — Gold (XAU/USD) Intraday Tactical Update (01:30 PM IST)
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD levels, chop zone ($4,320.00–$4,328.00), high-momentum squeeze trigger (> $4,332.00), and breakdown continuation trigger (< $4,318.00) following the London Open Asian range liquidity sweep to spot $4,323.60 entering the 4H Macro Demand Base / Daily 50 EMA ($4,318.00–$4,328.00).
- **Daily Plan & Mentorship Sync**: Appended updated AI-sourced Gold levels and comprehensive summary to `daily_plan.js` and synced the SMC breakdown in `Gold Setup v2/Gold_Learn.md`.

### v2.1.1 — NIFTY 50 Intraday Tactical Update (10:30 IST)
- **Live AI Nifty Tactical Recalibration**: Recalculated Nifty spot levels, chop zone (23,840.00–23,875.00), high-momentum squeeze trigger (> 23,883.00), and breakdown continuation trigger (< 23,840.00 / < 23,786.80) following the +95-point rebound to spot 23,881.65 testing the 15M ORB High / Day High resistance (23,882.95).
- **Daily Plan & Mentorship Sync**: Appended updated AI-sourced Nifty levels and comprehensive tactical summary to `daily_plan.js` and synced the SMC breakdown in `Utilities/Nifty_Learn.md`.

### v2.1.0 — Gold (XAU/USD) Intraday Tactical Update (23:40 IST)
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD levels, chop zone ($4334.00–$4342.00), high-momentum squeeze trigger (> $4348.00), and breakdown continuation trigger (< $4322.00) following the Level Exhaustion Breakdown to spot $4336.69 entering the 4H Macro Demand Base ($4322.00–$4335.00 / Daily 50 EMA $4328.90).
- **Daily Plan & Mentorship Sync**: Appended updated AI-sourced Gold levels and comprehensive summary to `daily_plan.js` and synced the SMC breakdown in `Gold Setup v2/Gold_Learn.md`.

### v2.0.9 — Gold (XAU/USD) Intraday Tactical Update (19:10 IST)
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD levels, chop zone ($4348.00–$4356.00), high-momentum squeeze trigger (> $4365.00), and breakdown continuation trigger (< $4335.00) following the +$20.30 relief bounce to spot $4352.45 into 15M Bearish FVG supply during London/NY overlap.
- **Daily Plan & Mentorship Sync**: Updated AI-sourced Gold levels and summary in `daily_plan.js` / `gold_daily_plan.js` and synced the SMC breakdown in `Gold_Learn.md`.

### v2.0.8 — Fix Nifty Markdown Section & Table Parsing
- **Fixed Section Header Extraction**: Updated `sectionHeaderRegex` to `(?:#{1,6}\s*)?(\d+\.\s*[^:\n]+:?)` in `levels.js` to correctly capture section headings for Nifty (which uses `## ` and lacks trailing colons) alongside BTC/GOLD (which use colons).
- **Embedded Markdown Tables**: Ensures any numbered section containing a native Markdown table correctly parses the embedded table while preserving the rich HTML styling of the surrounding section content.
- **Robust TP/SL Extraction**: Re-wrote the regex logic for the "Action Plan" summary tables so `TP:` and `SL:` bounds are extracted correctly regardless of their order. This natively supports Nifty's `\| **SL:**` formatting.

### v2.0.7 — Dynamic Summary Table Parsing Across All 4 Asset Scripts
- **Universal Multi-Asset Summary Table Parsing**: Enhanced `renderSummaryTableContent()` in `js/ui/levels.js` to dynamically match and parse briefing summaries for all 4 assets (**Gold**, **Bitcoin**, **S&P 500**, and **NIFTY 50**).
- **Dynamic Numbered Section Parser**: Uses regex section block extraction (`/^\s*(\d+\.\s*[^:\n]+:)/gm`) to convert Market Structure, SMC Confluence Levels, Chop Zones, High Momentum Scenarios, and 5-min Action Plans into adaptive, dark-themed HTML tables regardless of symbol or variant section titles.
- **Adaptive Column Header & Title Sizing**: Updated `.levels-summary-table th` and first-column `td` elements in `css/levels.css` and `js/ui/levels.js` to allow adaptive text wrapping (`white-space: normal; word-break: break-word;`) and flexible responsive widths across setup names, structure types, and header titles.
- **Structured Table Renderer in Levels Tab**: Upgraded `js/ui/levels.js` and `css/levels.css` to dynamically parse and render market summaries (for Gold, Bitcoin, S&P 500, and NIFTY 50) as clean, interactive dark-themed HTML tables.
- **Support for Structured & Markdown Tables**: Parses numbered sections (`1. Market Structure`, `2. SMC & Key Confluence Levels`, `3. Chop Zone`, `4. High Momentum Scenarios`, `5. Action Plan & Triggers`) as well as native Markdown tables (`| Header | ... |`) into structured UI table layouts with color-coded trade setup badges (`BUY` / `SELL`), price highlights, and responsive overflow wrappers.
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD support/resistance levels, chop zone ($4431.00–$4439.00), high-momentum triggers (short-covering breakout >$4440.00 / demand breakdown <$4426.00), and 5-min execution scenarios following London Close session exhaustion around spot $4434.83.
- **Daily Plan & Mentorship Sync**: Appended AI-sourced Gold levels and comprehensive summary to `daily_plan.js` and updated `Gold_Learn.md` with SMC institutional breakdown.

### v2.0.3 — Fix S&P 500 Summary History Persistence & Header Trigger Reason
- **Summary History Preservation**: Updated `update_daily_plan_js()` in `sp500_copilot_main.py` to prepend new S&P 500 summaries to `window.sp500DailyPlanSummary` instead of overwriting the array, preventing past summaries from getting wiped out.
- **Header Trigger Reason & Spot Extraction**: Added `Spot: {spot_price}` and `Trigger: {trigger_reason}` to S&P 500 summary headers, and updated `formatCompactPaneHeader()` in `js/ui/levels.js` to extract spot prices and trigger reasons cleanly across all summary formats.

### v2.0.2 — Gold (XAU/USD) Intraday Tactical Update & Daily Plan Sync
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD support/resistance levels, chop zone ($4426.00–$4434.00), high-momentum triggers (short-covering breakout >$4436.00 / demand breakdown <$4422.00), and 5-min execution scenarios following the New York session discount expansion to $4429.81 below the prior Day Low ($4445.60).
- **Daily Plan & Mentorship Sync**: Appended AI-sourced Gold levels and comprehensive summary to `daily_plan.js` and updated `Gold_Learn.md` with SMC institutional breakdown.

### v2.0.1 — Level Asset Tab Refreshed Notification Glow & Badges
- **Visual Refreshed Tab Notification**: Added animated pulsing glow effect (`.btn-tab-updated`) and glowing notification dot (`.unread-level-dot`) to inactive asset tabs (**NIFTY**, **GOLD**, **BTC**, **S&P 500**) whenever new levels or market summary updates are synced.
- **Smart Unread State Persistence**: Stores per-asset data signatures in `localStorage` (`levels_last_seen_sig_<ASSET>`) so unread status persists across sessions and is cleanly dismissed as soon as the user clicks the updated asset tab.

### v2.0.0 — S&P 500 Live Price Ticker & Backend Integration
- **S&P 500 Backend Price API**: Added server-side S&P 500 (`^GSPC`) fetching logic from Yahoo Finance to `/api/livePrices.js`, bypassing client-side browser CORS restrictions.
- **Frontend S&P 500 Live Floater Title & Formatting**: Updated `floaterTitle` in `js/ui/levels.js` to correctly display `S&P 500 LIVE` and apply `en-US` number formatting when the S&P 500 asset tab is selected.

### v1.9.9 — Fix Task Scheduler PowerShell Argument Escaping Syntax
- **Task Scheduler Argument Fix**: Fixed argument string parsing for `SP500_AI_Watchdog_15m` and `BTC_AI_Watchdog_15m` scheduled tasks by stripping trailing backslashes before closing quotes.
- **Flawless Automated Execution**: Resolved `TerminatorExpectedAtEndOfString` exit code `1` errors, restoring reliable 15-minute background watchdog execution (verified exit code `0`).

### v1.9.8 — Manual Start Option for Candle Timers
- **Manual Timer Start/Stop**: Added a Manual Start/Pause button (`▶` / `⏸`) to both the 5-Minute and 15-Minute candle timer cards on the Candle tab.
- **Standby Mode Overrides**: Allows users to manually start the timer countdown during Standby mode (outside session hours) while maintaining exact 5m / 15m candle close conditions.
- **Sound Alert Integration**: Retains all configured audio chimes and radar alerts as remaining time counts down to candle closes.

### v1.9.7 — Headless Windowless Execution Across All 4 Asset Watchdogs
- **Zero Pop-up Windows**: Updated Task Scheduler actions for Nifty, Gold, BTC, and S&P 500 to execute headlessly via PowerShell using `-NoProfile -WindowStyle Hidden`.
- **Silent Background Automation**: All 4 symbol watchdogs now evaluate market ticks and sync AI levels 100% invisibly in the background without spawning console windows or interrupting the desktop.

### v2.1.0 — Multi-Asset Daily Plan Recovery & Robust Parser Engine
- **Data Integrity & Array Restoration**: Restored all historical AI summaries and mapped levels for Nifty, Gold, Bitcoin, and S&P 500 in `js/data/daily_plan.js`.
- **Bracket-Balanced JS Parser**: Replaced fragile regular expression file slicers with a robust bracket-balanced parser in `prune_daily_plan.py` and asset copilot engines, preventing accidental array truncation when summaries contain backticks, quotes, or markdown tables.
- **Clean Sectional File Rebuilder**: Enforced strict variable formatting (`window.<asset>DailyPlanData` and `window.<asset>DailyPlanSummary`) with isolated sections for all 4 assets.

### v1.9.6 — Explicit Ad-Hoc Run Trigger Labeling
- **Ad-Hoc Trigger Normalization**: Updated manual launcher automation (`premarket_briefing.ps1 -Force` and client renderer `levels.js`) to label manual ad-hoc executions explicitly as `Trigger: Ad-Hoc Run`.
- **Clean Pane Header Output**: Renders ad-hoc header bars cleanly as `Nifty : 24071.75 : 12:51PM ,Aug 31 : Ad-Hoc Run` across all 4 instruments.

### v1.9.5 — Fix Pane Header Trigger Text Extraction & Redundant Timestamp Stripping
- **Trigger Text Extraction Fix**: Updated trigger parsing regex in `formatCompactPaneHeader()` in `js/ui/levels.js` to avoid truncating at colons in timestamp strings (e.g. `Trigger: 11:56 AM IST Pre-Market Briefing`).
- **Clean Label Formatting**: Automatically strips redundant leading timestamps from trigger text so pane headers render clean title strings (e.g. `Nifty : 24082.25 : 11:56AM ,Aug 31 : Pre-Market Briefing`).

### v1.9.4 — Fix SyntaxError: Unexpected end of input in levels.js
- **Syntax Error Fix**: Restored missing closing brace `}` for `initLevels()` in `js/ui/levels.js` at line 295, resolving `SyntaxError: Unexpected end of input` that broke script module loading and user login.
- **Service Worker Cache Invalidation**: Updated Service Worker cache version to purge stale browser caches.

### v1.9.3 — Compact Market Summary Pane Header & Body Deduplication
- **Sleek Compact Pane Headers**: Formatted accordion pane title bars into a high-signal key-info string (`Asset : Spot : Time ,Date : Trigger`) across all 4 assets (Gold, Nifty, BTC, S&P 500).
- **Body Text Header Deduplication (Option A)**: Automatically stripped the repetitive top title line from inside the card body so expanding the card immediately displays clean, structured analysis.

### v1.9.2 — S&P 500 Watchdog US Market Session Guard
- **S&P 500 Market Hours Filtering**: Implemented `is_us_market_session()` guard in `sp500_watchdog.py` to restrict background scans to active US market hours (5:00 PM IST – 2:30 AM IST, Mon–Fri).
- **Resource Optimization**: Automatically skips off-hours executions in <1 second without issuing redundant API calls or Git commits when the US market is closed.

### v1.9.1 — Dynamic Real-Time Date & Timestamp Briefing Automation Fix
- **Dynamic Briefing Prompt Fix**: Fixed `premarket_briefing.ps1` prompt template by replacing static hardcoded date strings with dynamic PowerShell variables (`$timeFormatted` and `$fullDateStr`).
- **Nifty Daily Plan Sync**: Generated and synced the **Aug 31, 2026** Nifty Pre-Market Tactical Briefing & levels into `daily_plan.js` and pushed to GitHub/Vercel.

### v1.9.0 — Fix ReferenceError: candles is not defined in Levels Evaluation
- **Bug Fix**: Resolved `ReferenceError: candles is not defined` crash in `js/ui/levels.js` by replacing an un-scoped historical candle loop with direct live market price evaluation against level boundaries (`pHigh`, `pLow`).
- **Live Alert & UI Stability**: Restored silent background price level evaluation, automatic level highlighting, auto-scrolling, and push entry/exit alert triggers for Nifty, Gold, and BTC assets.

### v1.8.9 — Automated Real-Time Levels Sync & Cache Invalidation
- **Automated Real-Time Levels Sync**: Eliminates the need for manual `Ctrl + F5` hard refreshes. The Levels tab now automatically fetches the freshest `daily_plan.js` from the server in the background whenever the user switches to the Levels tab, returns to the app (visibility change), or while actively viewing the tab (periodic polling loop).
- **Dynamic In-Memory Updates**: Fresh levels, AI pre-market briefings, and tactical summaries are evaluated and rendered seamlessly with zero page reload or user interruption, while preserving user reviewed outcome statuses.
- **Service Worker Query-Parameter Cache Matching**: Fixed Service Worker URL matching for `NETWORK_FIRST_FILES` to properly strip query parameters and hash fragments so data files with versioning or timestamp parameters are always fetched network-first.
- **Server-Aware Manual Sync**: Upgraded the "Sync Plan" button to fetch the latest `daily_plan.js` directly from the server with cache-busting headers and show responsive status feedback.
- **Master Agent Behavioral Rules Sync**: Mirrored the core global behavioral rules into `.agents/AGENTS.md` (including **DDC / Discuss-Discuss-Confirm**, **Assumptions Transparency**, **Root Cause & Fix Transparency**, and **Constraints Transparency**).

### v1.8.8 — Gold (XAU/USD) Intraday Tactical Update & Daily Plan Sync
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD support/resistance levels, chop zone ($4418.00–$4426.00), high-momentum triggers (short-covering breakout >$4430.00 / demand breakdown <$4412.00), and 5-min execution scenarios following the +$16.60 extreme price surge to $4422.51.
- **Daily Plan & Mentorship Sync**: Appended AI-sourced Gold levels and comprehensive summary to `daily_plan.js` and updated `Gold_Learn.md` with SMC institutional breakdown.

### v1.8.7 — Gold (XAU/USD) Intraday Tactical Update & Daily Plan Sync
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD support/resistance levels, chop zone ($4402.00–$4410.00), high-momentum triggers (short-covering breakout >$4415.00 / demand breakdown <$4395.00), and 5-min execution scenarios following the Asian session level exhaustion breakdown below $4420.00 to $4405.91.
- **Daily Plan & Mentorship Sync**: Appended AI-sourced Gold levels and comprehensive summary to `daily_plan.js` and updated `Gold_Learn.md` with SMC institutional breakdown.

### v1.8.6 — Gold (XAU/USD) Intraday Tactical Update & Daily Plan Sync
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD support/resistance levels, chop zone ($4451.00–$4458.00), high-momentum triggers (short-covering breakout >$4462.00 / demand breakdown <$4445.00), and 5-min execution scenarios following the Asian session downside liquidation cascade to $4454.51.
- **Daily Plan & Mentorship Sync**: Appended AI-sourced Gold levels and comprehensive summary to `daily_plan.js` and updated `Gold_Learn.md` with SMC institutional breakdown.

### v1.8.5 — Gold (XAU/USD) Intraday Tactical Update & Daily Plan Sync
- **Live AI Gold Tactical Recalibration**: Recalculated XAU/USD support/resistance levels, chop zone ($4505.00–$4511.00), high-momentum triggers (breakout >$4516.00 / breakdown <$4497.00), and 5-min execution scenarios following the downside liquidation cascade to $4508.28.
- **Daily Plan & Mentorship Sync**: Appended AI-sourced Gold levels and comprehensive summary to `daily_plan.js` and updated `Gold_Learn.md` with SMC institutional breakdown.

### v1.8.4 — NIFTY Intraday Tactical Update (Structural Invalidation Recalibration)
- **Live AI Tactical Recalibration**: Recalculated Nifty support/resistance levels, chop zones (24,240–24,265), high momentum explosive triggers (breakout >24,270 / breakdown <24,230), and 5-min execution scenarios following the >80 pt structural expansion from Day Open (24,175.75).
- **Daily Plan Data Sync**: Updated `daily_plan.js` with real-time AI-sourced levels and tactical action plan summary for live app interface rendering.

### v1.8.3 — Pre-Market AI Briefing & Daily Plan Sync (Aug 25, 2026)
- **Pre-Market Briefing & SMC Levels**: Mapped pre-market Nifty structure, Order Blocks, FVGs, and liquidity triggers following overnight global risk-off cues and GIFT Nifty gap-down indications.
- **Daily Plan Data Sync**: Appended AI-sourced key levels, chop zones (24,160–24,210), breakdown triggers (24,136), and short-covering thresholds (24,255) into `daily_plan.js`.

### v1.8.2 — NIFTY Intraday Tactical Update (Structural Invalidation Recalibration)
- **Live AI Tactical Recalibration**: Recalculated Nifty support/resistance levels, chop zones (24,175–24,205), high momentum explosive triggers (breakout >24,215 / breakdown <24,170), and 5-min execution scenarios following the >80 pt structural shift from Day Open (24,285.05).
- **Daily Plan Data Sync**: Updated `daily_plan.js` with real-time AI-sourced levels and tactical action plan summary for live app interface rendering.

### v1.8.1 — Mapped Levels Source Filter
- **Source Filter Dropdown**: Added an "All Sources" filter dropdown in the Mapped Levels panel header. Users can now filter level cards by source (BT, SM, CETA, AK, etc.) to focus on levels from a specific channel.
- **Dynamic Options**: Filter options are automatically populated from the sources present in mapped levels and update as levels are added, synced, or uploaded.
- **Filtered Count Display**: Level count badge shows filtered vs total count (e.g. "3/8 Levels") when a source filter is active.

### v1.8 — Intraday Watchdog & AI Push Notifications
- **Intraday AI Re-Calibration**: The Antigravity 15M Copilot now features an autonomous Watchdog that monitors live market conditions for Extreme Gap Stabilization (>100 pts), Structural Invalidation (>80 pts shift), and Institutional Volume Anomalies (>3x volume spike). 
- **Real-Time App Notifications**: When the Watchdog is triggered, it recalculates the Nifty Intraday Tactical Plan in the background and instantly fires a POST payload to the Trading Journal's `/api/tvWebhook` endpoint.
- **In-App Alerts**: Users instantly receive a push notification and in-app Toast saying `🚨 AI ALERT: NIFTY 50 - New AI levels mapped! Trigger: [Reason]` alerting them to refresh their Daily Levels tab to view the newly synced intraday No-Trade and High-Momentum zones.

### v1.7 — Levels Tab Real-Time Live Price & Floater Updates
- **Active Tab Real-Time Polling**: The Daily Levels tab now actively polls the live Nifty price every 15 seconds while open, ensuring the floating toolbar displays real-time prices without requiring manual reloads or push alerts to be toggled on.
- **Immediate Refresh on Navigation & Visibility**: When switching to the Daily Levels tab or foregrounding the app, live prices and level evaluations refresh immediately.
- **Cache Prevention**: Added strict `Cache-Control: no-cache, no-store, must-revalidate` headers on `/api/niftyCandles` and `/api/livePrices`, plus timestamp cache-busting on client-side fetches to prevent stale cached candle responses.
- **Live Tick Flash Animations**: Added real-time green/red tick animations to the floating toolbar price to visually indicate price changes on each update.

### v1.6 — Android Background Keep-Alive (Silent Audio Media Session)
- **Silent Audio Keep-Alive**: "Keep Open" mode now plays an inaudible looping WAV track via an `<audio>` element. Android Chrome treats the PWA as an active media player, elevating process priority so the Low Memory Killer will not suspend or kill the app while backgrounded.
- **Media Session Integration**: Registers `navigator.mediaSession` metadata so the Android notification tray / lock-screen shows "Trade Journal – Active" instead of a generic media notification. Lock-screen pause/play controls are intercepted to prevent accidental stop.
- **Auto-Restart on Foreground**: When the app returns to the foreground after backgrounding, silent audio and wake lock are automatically re-acquired if they were paused by the OS.
- **Autoplay Policy Handling**: On cold start with "Keep Open" already enabled, defers silent audio start until the first user interaction (tap/click) to comply with browser autoplay policies.

### v1.5 — Candle Timer Enhancements
- **Timer Enable/Disable Toggle**: Added dedicated enable/disable toggle buttons for both the 5-minute and 15-minute candle timers directly in the Levels tab HUD.
- **Early Audio Triggers**: Adjusted audio triggers to prevent overlapping sounds. The 5-minute timer now plays 10 seconds before the candle close, and the 15-minute timer plays 5 seconds before the candle close.

### v1.4 — Android Keep App Active & Seamless Session Persistence
- **Keep App Active Mode**: Added a toggle in Settings to request Screen Wake Lock (`navigator.wakeLock.request('screen')`), keeping the screen active and reducing OS background suspension.
- **Android Battery Setting Guidance**: Included clear instructions in Settings for configuring Android App Info → Battery → "Unrestricted" mode to prevent Android OS Low Memory Killer from suspending the app process.
- **Automated Lifecycle State Persistence**: Volatile application state (`activeView` tab, `activeFolder`, tag filters, `groupMode`, scroll positions, open trade modal drafts) is automatically saved to `localStorage` on `visibilitychange` (`hidden`), `pagehide`, and `beforeunload`.
- **Seamless Auto-Restoration**: When returning to the app after process termination/discard by Android OS, the app automatically restores the exact tab, filter selections, draft modal, and scroll position so no work or context is lost.

### v1.1 — Trade log, summary & smart categorization
- Added **Trade Log** tab: per-day trade entries (capital, no. of trades, gross/net P/L, duration, comments), CSV export, and analytics (total P/L, win-day rate)
- Added **Summary** tab: weekly/monthly overview with stats on observations, priority breakdown, folder breakdown, category breakdown, top tags, and trade performance
- Added **Settings** tab: configurable default grouping, account info, sign out
- Added rule-based **auto-categorization**: observations are scanned for keywords (e.g. "breakout", "fomo", "bug") and a category suggestion banner appears, which can be accepted (tags + optionally moves to matching folder) or dismissed
- Tiles are now **expandable/collapsible** (tap to expand for full image, link, folder/priority details, and logged timestamp)

### v1.2 — Multi-entry, grouping, archive & layout improvements
1. **Tag autosuggest**: tag input now shows a dropdown of all tags you've used before (HTML datalist), so you can reuse existing tags consistently.
2. **Multiple observations per popup**: the "New Observation" modal now supports adding multiple separate observations in one go via "+ Add another" — each with its own text, link, image, tags, folder, and priority. Edit mode remains single-observation.
3. **Technical as default folder**: new observations default to the "Technical" folder (or the currently active folder tab if one is selected) instead of always defaulting to the first folder.
4. **Responsive grid layout**: on wide screens (≥820px), observations arrange in a multi-column grid instead of a single vertical column. High-priority tiles span 2 columns (larger), making them stand out. On screens ≥1400px, the grid uses larger columns.
5. **Three grouping modes** on the dashboard (replacing the old date/priority sort dropdown):
   - **Date** (default): grouped by day, with observations inside each day sorted by priority (high → low), then newest first.
   - **Priority**: grouped into High / Medium / Low sections.
   - **Tags**: grouped by each tag (an observation with multiple tags appears under each), plus an "Untagged" group.
   The default grouping can be set in Settings.
6. **Archive observations**: the edit modal now has an "Archive"/"Unarchive" button. Archived observations are hidden from the dashboard by default. A "🗄 Archived" toggle in the filter row shows only archived observations.
7. **Image-pending flag**: a new checkbox "Add image later (mark as pending)" in the observation form marks an observation as awaiting an image. These show a "Image pending" badge on their tile. A "📷 Pending" toggle in the filter row filters the dashboard to only these observations.
8. **Tag-click filtering**: tapping any tag chip on a tile filters the dashboard to only observations with that tag. An active filter chip appears in the filter row; tap it to clear the filter.
9. **Revision/swipe mode**: see v1.3 below — now fully built.
10. **Fullscreen toggle**: a new ⛶ button in the top bar toggles the browser's fullscreen mode for an immersive view. The app remains installable as a home-screen icon on Android via Chrome's "Add to Home Screen" (PWA manifest unchanged).
11. **Lightbox centering fix**: tapping an image now opens it centered on screen (previously appeared anchored to the bottom).

#### Updated data model
```
users/{uid}/observations/{obsId}
  ...(existing fields)...
  - archived: boolean        // hidden from dashboard unless "Archived" filter is on
  - imagePending: boolean     // true if image is intended to be added later
```

### v1.3 — Revision (swipe review) mode
A new **Revision** tab provides a Tinder-style swipeable card stack for reviewing your observations:
- **Queue order**: cards are ordered by date (most recent day first), then by priority within that day (High → Medium → Low), then newest-first. Only non-archived observations are included.
- **Swipe right** (or tap "Reviewed"): marks the observation as reviewed for today — it won't reappear in the queue again today.
- **Swipe left** (or tap "Needs attention"): marks the observation as reviewed *and* flags it as needing attention (flag is stored, available for future use e.g. filtering/highlighting).
- **Progress bar**: shows "reviewed / total" for the day at the top of the screen.
- **Reset**: a "↺ Reset" button clears today's reviewed/flagged list, bringing all observations back into the queue. Per your preference, this is **manual only** — there's no automatic midnight reset, so your progress persists across app reloads until you reset it yourself.
- Each card shows the observation's text, image (tap to view full-screen), link, tags, folder(s), and date/time — same content as a dashboard tile, in a focused single-card view.
- When the queue is empty, an "All caught up for today" message is shown (or "No observations to review yet" if you have none at all).

#### New data model
```
users/{uid}/revisionState/{YYYY-MM-DD}
  - reviewed: string[]   // observation ids reviewed today (swiped right or left)
  - flagged: string[]    // observation ids swiped left ("needs attention") today
  - updatedAt: timestamp
```

### v1.4 — AI Coach tab (Gemini-powered psychology summaries)

A new **AI Coach** tab powered by Google Gemini 1.5 Flash, acting as a professional trading psychologist and performance coach.

#### What it does
- **Weekly summary**: every Sunday at 23:59 UTC, a Cloud Function reads all your observations from the past 7 days and sends them to Gemini for deep analysis.
- **Monthly summary**: runs at 23:59 UTC on the 1st of every month for the past 30 days.
- **Manual "Generate now" button**: tap it anytime in the AI Coach tab to generate a summary on demand (useful for testing or mid-week reviews).
- The AI reviews observations in context (date, folder, priority, tags) and produces a structured markdown report covering:
  - **Knowledge Issues** — repeated gaps in market understanding
  - **Execution Issues** — entry/exit problems, hesitation, impulsiveness
  - **New Learnings** — genuine insights and positive adjustments
  - **Discipline** — FOMO, emotional control, rule-following patterns
  - **Stage-wise Patterns** — Pre-market, Analysis, Execution, Trade management

Summaries are stored in Firestore (`users/{uid}/aiSummaries`) and appear in the AI Coach tab instantly via a real-time listener. Past summaries are shown as collapsible cards (most recent expanded by default), filterable by Weekly / Monthly.

#### New data model
```
users/{uid}/aiSummaries/{id}
  - type: "weekly" | "monthly"
  - content: string          // full markdown text from Gemini
  - entryCount: number       // how many observations were analyzed
  - periodStart: timestamp
  - periodEnd: timestamp
  - createdAt: timestamp
```

#### One-time setup (required before deploying)

**Step 1: Get a Gemini API key**
1. Go to https://aistudio.google.com/apikey
2. Create an API key (free tier is sufficient)
3. Copy the key (it starts with `AIza...`)

**Step 2: Store the key as a Firebase secret**
```bash
cd trading-journal
firebase functions:secrets:set GEMINI_API_KEY
# paste your key when prompted, press Enter
```

**Step 3: Upgrade to Blaze (required for Cloud Functions)**
Cloud Functions require the Blaze (pay-as-you-go) plan. At the volume of 1–2 calls per week the costs will be negligible (well within free tier quota). Visit:
https://console.firebase.google.com/project/trade-journal-4271e/usage/details

**Step 4: Deploy functions + hosting**
```bash
cd functions && npm install && cd ..
firebase deploy
```
This deploys both hosting (the UI) and the Cloud Functions in one step.

**Step 5: Verify**
- In Firebase Console → Functions, you should see `weeklyAiCoachSummary`, `monthlyAiCoachSummary`, and `generateAiCoachSummary` listed.
- In the app, go to AI Coach tab → tap "Generate now" → a summary should appear within 30 seconds.

### v1.4.1 — Updated for Google's new AQ. auth key format

Google changed its Gemini API key format in mid-2026. All new keys generated in AI Studio now start with `AQ.` (called "auth keys"). The old `AIza...` standard keys are being phased out.

**Changes made:**
- Switched from the deprecated `@google/generative-ai` SDK (EOL Nov 2025) to `@google/genai` (the new unified SDK that supports `AQ.` keys)
- Updated the API call syntax from `genAI.getGenerativeModel()` to `ai.models.generateContent()`

**Your `AQ.` key will work fine** — just store it as the Firebase secret exactly as-is:
```bash
firebase functions:secrets:set GEMINI_API_KEY
# paste your AQ.xxx key when prompted
```

### v1.5 — Bug fixes, offline images, and app health tools

This update covers one working session's worth of fixes and additions — mostly things that were broken plus a few tools to catch the next problem faster.

#### What was actually broken, and is now fixed

1. **Adding a new observation was completely broken.** Tapping **+** crashed the app instantly with no visible error. This happened because the "New Observation" popup had been redesigned to support multiple entries, but the code behind the **+** button was never updated to match — it was still looking for old field names that no longer existed. Rewritten so the popup and the code behind it agree with each other again.
2. **Light mode header was unreadable.** Switching to light theme (the sun icon) left the top bar (where it says "Dashboard") almost invisible — dark text on a dark background that never switched to light. Fixed.
3. **Revision (swipe review) mode had a stuck/glitchy animation.** Swiping a card away could leave things looking frozen or show the wrong card flashing in briefly. Root cause: when a card had a link preview (e.g. a Google Drive image/video), the app didn't reserve space for that preview while it was loading, so the card's size jumped around and briefly showed the card behind it. Fixed by reserving the space up front, regardless of how long the image takes to load.
4. **Revision cards now show newest-first** instead of oldest-first.
5. **Trade Log wasn't loading**, showing a Firestore "index required" error. This wasn't a bug in the app's logic — Firestore just needed a one-time index for the trade-sorting query, which is now set up.
6. **Dashboard tiles looked scattered/out of order** on wider screens (tablet/desktop width), with gaps and tiles appearing out of date order. This was a side effect of the "smart-fill" grid layout trying to pack tiles tightly and reordering them to do it. Switched to a layout that fills top-to-bottom in the correct order, like a Pinterest-style layout, with no reordering. Also bumped up the note text size slightly for readability.

#### New capability: offline images

Previously, images (from Google Drive/TradingView links) only ever loaded fresh from the internet — no internet meant no images, even for observations you'd already opened before.

Now, any image or video you've successfully viewed at least once while online gets quietly saved on your device. If you open the app later with no signal (e.g. on the train, in a basement), those previously-viewed images will still show up. New images you've never opened before still need an internet connection the first time.

**Nothing to set up for this — it works automatically** once the updated `sw.js` file is deployed.

#### New tools (for catching problems faster next time)

These don't change how the app looks or behaves day-to-day — they're safety nets for future development.

1. **Error notifications.** If something breaks while you're using the app, you'll now see a small toast message ("Something went wrong — check console for details") instead of the app just silently failing with no feedback. This makes it possible to notice a bug immediately instead of days later.
2. **Automatic cache-version bumping.** Every deploy, the app needs to tell your phone's browser "hey, I've changed, fetch the new version." This used to require manually editing a version number in `sw.js` and remembering to do it every time — easy to forget, which causes the classic "I fixed it but the app still shows the old broken version" problem. There's now a script (`generate-version.js`) that does this automatically based on what actually changed, so it can't be forgotten.
3. **Automated "smoke test."** A script that opens the app, logs in, clicks through every tab, and adds a test observation — the exact same flow that broke in bug #1 above — and reports failure the moment anything goes wrong, instead of only being noticed when actually used. Optional to run, but useful before deploying a change to double check nothing obvious broke.

#### Setup steps for this update

**For the offline images and error notifications (steps 1–2, required):**
1. Replace these files in your project with the updated versions: `styles.css`, `sw.js`, `js/ui/dashboard.js`, `js/ui/revision.js`.
2. Add the new file `js/utils/error-tracking.js`.
3. Open your real `app.js` (the short one that just has a list of `import` lines near the top) and add this one line near the other early imports, before the UI modules:
   ```js
   import './js/utils/error-tracking.js';
   ```
4. Deploy Firestore indexes so the Trade Log works again:
   ```bash
   firebase deploy --only firestore:indexes
   ```
   (merge the provided `firestore.indexes.json` into your existing one if you already have one, rather than replacing it wholesale)
5. Deploy as usual:
   ```bash
   firebase deploy --only hosting
   ```

**For the new dev tools (steps 3, optional, no impact on the live app if skipped):**
1. Put `generate-version.js` in your project's root folder (same level as `index.html`). From now on, run `node generate-version.js` once, right before every `firebase deploy --only hosting`.
2. The smoke test lives in its own separate `smoke-tests` folder so it doesn't interfere with your existing Cloud Functions setup. See the setup instructions provided separately in chat for installing and running it — it needs a one-time `npm install` and a dedicated test login (not your real account) before first use.

### v1.6 — Candle Checklist tab

A completely new **Candle Checklist** tab for structured, repeatable analysis of Nifty 5-minute candles at key times during the trading session.

#### What it does

- **Templates** — Create and edit named checklist templates with two categories of checks:
  - **Observatory**: what you observed in the candle (e.g. "Body > 60%", "Wick rejection high")
  - **Decision**: your decision criteria (e.g. "Risk defined", "Not in consolidation zone")
  - Templates are saved to Firestore and available across sessions.

- **Live candle runner** — When a template is selected, the full checklist renders as two columns:
  - ✅ **Selected (green)** — items you've confirmed as true
  - ❌ **Not Selected (red)** — items you have not confirmed
  - Tap any item to toggle it between columns with a smooth animation.

- **IST candle time auto-guide** — A live clock calculates the correct 5-minute Nifty candle reference time based on IST. Accounts for the standard T−30s to T+3m30s logging window. Updates every second while the tab is active; pauses if you manually edit the field.

- **Run logging** — Each checklist run captures:
  - Logging time (IST)
  - All selected and unselected checks per category
  - Optional: link to a Trade Log entry (dropdown, newest-first)
  - Optional: outcome (W / L / CTC)
  - Optional: chart screenshot (file upload or paste from clipboard with Ctrl+V)

- **Previous runs panel** — The right-hand panel shows all saved runs for the active template in **LIFO order** (newest first). The panel fills all available vertical space and has a custom smooth scrollbar for older entries. Any run can be reloaded into the runner for editing by clicking **Edit Run**.

- **"Taking the trade?" toggle** — A `No / Yes` toggle at the bottom of the runner. Clicking **Yes** immediately opens the pre-trade checklist popup (the same modal accessible from the dashboard FAB).

- **Pre-trade checklist FAB** — A `✓` floating button appears in the bottom-right corner while on the Candle Checklist tab, giving instant access to the pre-trade checklist popup. The dashboard `+` FAB hides while on this tab (and vice versa) so they never overlap.

- **Trade Log integration** — When you open any trade entry in the Trade Log tab, a new **📈 Candle Checklist Runs** section appears in the modal showing all candle checklist runs that were linked to that trade. Each row shows template name, candle time, pass score (x/y, %), and outcome badge. A **View** button closes the trade modal, switches to the Candle Checklist tab, and reloads that run for editing.

#### New Firestore data model

```
users/{uid}/candleChecklistTemplates/{templateId}
  - name: string
  - observatory: string[]      // list of observatory check labels
  - decision: string[]         // list of decision check labels
  - createdAt: timestamp
  - updatedAt: timestamp

users/{uid}/candleChecklistRuns/{runId}
  - templateId: string
  - templateName: string
  - loggingTime: string        // IST time string e.g. "11:30 AM"
  - selected:
      observatory: string[]    // items the user selected (ticked green)
      decision: string[]
  - unselected:
      observatory: string[]    // items not selected (red)
      decision: string[]
  - outcome: "W" | "L" | "CTC" | ""
  - linkedTradeId: string | null   // Firestore ID of a linked trade log entry
  - chartImage: string | null      // base64 encoded, resized to ≤1024px
  - createdAt: timestamp
  - updatedAt: timestamp
```

#### New files added

| File | Purpose |
|---|---|
| `js/ui/candleChecklist.js` | Full UI controller: template selector, runner, IST timer, image paste, run save/load, FAB wiring, trade modal integration |
| `js/services/candleChecklist.js` | Firestore listeners and CRUD for templates and runs |

#### Files modified

| File | Change |
|---|---|
| `index.html` | New `Candle Checklist` nav tab + full view HTML (runner, columns, previous runs panel, FAB) |
| `styles.css` | Grid layout, green/red column theming, custom scrollbar, FAB-secondary style, "Taking the trade" toggle |
| `js/state.js` | Added `candleChecklistTemplates` and `candleChecklistRuns` arrays |
| `js/dom.js` | Exported `viewCandleChecklist` DOM reference |
| `js/ui/auth.js` | Subscribe/unsubscribe candle Firestore listeners on login/logout |
| `js/ui/common.js` | Tab switching logic for Candle Checklist view + FAB visibility toggle |
| `js/ui/checklists.js` | Exported `openChecklistModal` so candle tab can open the pre-trade popup |
| `js/ui/tradelog.js` | Calls `renderLinkedCandleRuns(tradeId)` when opening a trade entry |
| `app.js` | Imports `js/ui/candleChecklist.js` |
| `sw.js` / `generate-version.js` | Both new files added to precache manifest |

#### Deploy steps

```bash
node generate-version.js
firebase deploy --only hosting
```

### v1.7 — TradingView Webhooks

A new **TV Notifications** tab to receive real-time alerts from TradingView webhooks.

#### What it does
- **Webhook Integration** — Generates a unique secure URL to paste into TradingView alerts.
- **Real-time Feed** — Alerts arrive instantly in the TV Notifications tab and as in-app toast popups when the app is open.
- **Auto Cleanup** — Alerts older than 2 days are automatically deleted by the Cloud Function to save space.
- **Filtering** — Filter alerts by Buy, Sell, Exit, or All.

#### New data model
```
users/{uid}/tvNotifications/{id}
  - raw: string
  - symbol: string
  - action: string
  - price: number
  - strategy: string
  - interval: string
  - read: boolean
  - receivedAt: timestamp

webhookTokens/{token}
  - uid: string
  - createdAt: timestamp
```

#### Setup required for this update
Because we avoided a paid Firebase plan, the webhook is built for **Vercel Serverless Functions**.
1. Import this repository into Vercel.
2. In your Vercel project settings, add an Environment Variable named `FIREBASE_SERVICE_ACCOUNT`.
3. Generate a new Private Key in Firebase Console > Project Settings > Service Accounts.
4. Copy the entire JSON file contents and paste it as the value for `FIREBASE_SERVICE_ACCOUNT` in Vercel.
5. Deploy to Vercel. Your frontend and API will automatically work.

### v2.0+ Updates (Checklists & Logging)

1. **Pre-trade Checklists**: Access your custom checklist templates from the settings or the FAB.
2. **Candle Checklists**: A specialized checklist format for reviewing individual candles.
    - **Templates**: Define checklists with *Positive Decisions* (choose factors), *Negative Decisions* (reject factors), and *Observatory* checks. Now supports template deletion directly from the view.
    - **Runs (Logs)**: Log whether you "Considered" taking the trade, along with any chart image, linked trade, and your textual **Note/Analysis**.
    - **Management**: You can easily delete any previous Pre-trade or Candle Checklist run if needed (just tap "Delete" next to the "Edit" button).
3. **Delete capability across logs**: Both pre-trade checklist logs (linked to trades) and candle checklist runs can now be freely edited or deleted.
4. **Structured Decision Rules**: Split the Decision category into Positive (choose) and Negative (reject) triggers, ordering them above the Observatory sections for quick validation.

### v1.2.0 — Sequential Signal Trigger System

1. **Sequential Trigger Rules**: Define rules that trigger only when 2 to 5 specific messages arrive in an ordered sequence (e.g. M1 $\rightarrow$ M2 $\rightarrow$ M3).
    - **Timeframe-based Expiry**: The tracking state automatically expires if the next step does not arrive within a configurable multiplier of the M1 chart timeframe (e.g. 1-minute chart alert has a 6-minute window by default).
    - **Casing & Duplicate Handling**: Casing is automatically ignored during matching, and a new M1 alert restarts the tracking sequence, resetting previous in-progress states.
2. **Split-Pane TV Notifications Dashboard**: The TV Notifications tab is now partitioned:
    - **Left Pane**: Live stream of raw incoming alerts from TradingView.
    - **Right Pane**: Setup panel for active rules, progress counters, and final trigger event logs.
3. **Editable Logs & Outcome Filtering**: Completed triggers generate detailed logs capturing symbol, timeframe, date, and price. Outcomes (`Pending`, `Profit`, `Loss`) and custom notes can be edited inline. Logs are filterable by symbol name and outcome.
4. **CSV Exporting**: Easily download filtered log records as a standardized, quoted CSV spreadsheet file.
5. **Telegram Push Notifications**: Push triggers instantly to your Telegram group, private chat, or channel using a custom bot. Set up and test credentials directly in Settings.
6. **Log Auto-Clean**: Auto-cleans logs older than 7 days automatically inside the backend webhook. Can be toggled on/off in the logs list header.
7. **Serverless Execution Safety**: Awaits background promise completion in Vercel Serverless Functions to guarantee reliable Firestore writes and Telegram calls before Vercel freezes the execution thread.

### v2.1.0 — Sequence Rule Toggle, Push Preferences & TV Dashboard UX

1. **Sequence Rule Enable/Disable Toggle**: Added an interactive toggle switch directly on the sequence rule cards in the right pane of the TV Notifications view. Users can easily enable/disable any sequence rule. Disabling a rule automatically clears any active in-progress states in Firestore and stops monitoring incoming TradingView alerts for that rule in the engine.
2. **Push Notification Preferences**: Added a toggle switch under Settings to configure system-level push notifications for *every* incoming TradingView alert (disabled by default to prevent notification fatigue). Important sequence completion notifications remain always-enabled.
3. **Collapsible Live Alerts Feed**: Incoming alerts in the TV Notifications left pane are now automatically grouped into collapsible symbol accordion panes with unread count badges.
4. **Rich Notifications & Audio**: Sequence triggers now display persistent, rich HTML toast cards (showing symbol, timeframe, price, and steps) and play a synthetic dual-tone Web Audio chime.
5. **Vercel Network Stability**: Rewrote the Telegram push engine using Node's native HTTPS module to ensure stable and guaranteed payload delivery before Vercel Serverless Functions freeze execution threads.
6. **Layout Adjustments**: Reordered the TV Notifications right pane: the Trigger Logs panel is now positioned at the top, and the Sequential Rules panel is configured as a compact accordion by default.
### v2.2.0 — 29 Jul 2026 — Daily Levels Tab & Telegram Reliability Fix

#### Daily Levels Tab
A new **Levels** tab for pre-market trade planning, ported from a standalone prototype into the main app.

- **Plan a Trade form**: Enter key price levels/zones, bias direction (Bullish/Bearish/Neutral), expected behavior (Gap Up, Sweep & Reversal, Consolidation, etc.), and TP/SL targets.
- **Visual Chart Map**: All levels auto-plot on a vertical price axis with colored annotations — green for bullish, red for bearish, amber for neutral — with dashed connectors and glowing borders.
- **Mapped Levels list**: Cards showing each planned level with inline-editable fields. Sorted by price (highest first).
- **Collapsible panels**: Both the form and levels list collapse for a cleaner view.
- **Clear All**: One-click button to wipe all levels at end of day. Data stored in browser `localStorage` (no Firestore needed).
- **Responsive**: On narrow screens, the chart appears on top and the form below.

#### New files
| File | Purpose |
|---|---|
| `css/levels.css` | All styling for the Levels tab (layout, chart annotations, cards, responsive) |
| `js/ui/levels.js` | Full UI controller: form handling, card injection, chart rendering, localStorage persistence |

#### Files modified
| File | Change |
|---|---|
| `index.html` | New `Levels` nav tab + full view HTML inside `app-screen` |
| `js/dom.js` | Exported `viewLevels` DOM reference |
| `js/ui/common.js` | Tab switching logic for Levels view |
| `app.js` | Imports `js/ui/levels.js` |

#### Telegram Notification Reliability Fix
Fixed intermittent Telegram notification drops on Vercel. The `sendTelegramNotification()` call in `sequenceEngine.js` was fire-and-forget (`.catch()` only, not `await`ed). On Vercel serverless functions, this meant the function context could freeze/terminate before the Telegram HTTP request completed, silently dropping the notification. Now properly `await`ed so the Telegram API call always completes before the function exits.

### v2.2.2 — 31 Jul 2026 — Automated Daily Plan Push
- Added auto-loading logic to `levels.js` to automatically fetch daily trade plans injected from local AI scripts via `js/data/daily_plan.js`.
- Ignored `daily_plan.js` in Git to keep data pushes strictly local and prevent version history pollution.

### v2.2.1 — 31 Jul 2026 — Alert Parser Fix & Trigger Log Grouping

#### Smart Symbol Detection for TradingView Native Alerts
TradingView's built-in crossing/price alerts use the format `XAUUSD, 5 Crossing Up price 4091.250 in 2026-07-30T13:35:00Z TF`. The old parser misidentified the ISO date string (`2026-07-30T13`) as the symbol because the `in` keyword in the fallback regex matched the datetime. Three fixes applied:
- **New TradingView native format detector** — dedicated regex catches `SYMBOL, TF condition price PRICE in DATETIME` immediately
- **ISO date guard** — `isIsoDateLike()` rejects any string starting with `YYYY-MM` from being treated as a symbol
- **Keyword-as-symbol fallback** — if the first token looks like a symbol (e.g. `XAUUSD,`), strips the comma and uses it
- Also strips trailing commas (not just colons) from the keyword token

#### Trigger Logs Grouped by Date → Symbol
The Trigger Logs section now groups entries by date (IST), then by symbol within each date:
- **Today** is always expanded by default, with a blue accent border and "· Today" label
- **Previous days** are collapsed — click to expand
- **Symbol sub-headers** appear within each date when there are multiple symbols on the same day
- Each card retains full functionality (outcome dropdown, notes, delete)

### v2.3.0 — 1 Aug 2026 — Stocks Tab & Automated Canva Scanner

A new **Stocks** tab to manage and track stock setups scanned from Canva reports.

#### What it does
- **Stocks Dashboard** — A premium, responsive layout showcasing stock names, tickers, summaries, date, source, and timeframe.
- **Zero-Manual-Step Ingestion** — AI scans the Canva presentation and writes to `js/data/scanned_stocks.js`. When the app loads (locally or on Vercel), it automatically syncs any new entries directly into Firestore under `/users/{userId}/stocks`.
- **Compound Database Keys** — Uses `TICKER_dateOfRun` (e.g. `SOLARINDS_2026-07-26`) as the document key to allow scanning the same stock on multiple dates while updating/merging data for the same day.
- **Premium Table UI** — Built custom visual badges:
  - Clickable TradingView badges (`📊 TV` link button).
  - Timeframe status pills (blue for Daily, purple for Weekly).
  - Traded status indicator badges (glowing green for Yes, dim grey for No).
- **Inline Editing** — Every field is editable inline and updates Firestore immediately on blur/change. Ticker and Sector fields are now clean text hyperlinks that open TradingView; simply double-click them to enter edit mode.
- **Sorting & Grouping** — Group entries dynamically by **Source** or **Date of Run**, and sort them alphabetically by **Stock Name** or by **Date of Run** (newest first). **Defaults to Date of Run (Descending)**.
- **Bulk Operations** — Select multiple rows via checkboxes and delete them instantly via the Delete Selected button.
- **Interactive Table Headers** — Click directly on column headers (Stock Name, Date, TF, Traded) to toggle sort order, or click **Source** to toggle grouping. Active sorting/grouping shows directional arrow indicators (`▲`/`▼`/`📁`) highlighted in active blue.
- **Watchlist Copying** — Added **Copy Delta** (latest run date) and **Copy Full** buttons to instantly copy formatted exchange-prefixed tickers (`NSE:TICKER` or `BSE:TICKER`) to your clipboard for bulk copy-pasting into TradingView.
- **Timeline Prepending & Highlighting** — Daily scanner runs prepend updates chronologically at the top of the summary text (e.g. `[Date] Update Text`). Updated stocks get a soft row highlight that automatically clears when clicked/viewed.
- **Tab Layout & Overlap Fixes** — Prevented tab button overlap by shortening names (e.g., `Candle`, `TV Alerts`) and changing nav styling from `flex: 1` to `flex: 0 0 auto` with increased horizontal spacing to enable horizontal scrolling on small screens.
- **Local Scanner Script** — Created `stock_scanner.py` and `run_scanner.bat` inside the `C:\Nitish\ClaudeApps\Utilities\` directory. Supports scanning both Canva presentation URLs and public Telegram channel preview widgets (`t.me/s/...`).
- **Telegram Channel Source Mapping** — The scanner extracts the exact Telegram channel name from the URL (e.g., `EquiAlpha_stocks`) and assigns it directly to the stock's "Source" metadata field.
- **SSL Bypass Support** — Configured unverified SSL contexts for the Python request engine to avoid Windows security cert verification halts on local networks.

#### New files added
- `js/services/stocks.js` — Firestore operations (snapshot subscriptions, batch inserts, updates, deletions).
- `js/ui/stocks.js` — Rendering, group/sort managers, and inline edit logic.
- `js/data/scanned_stocks.js` — Scanned stocks JSON data structure.
- `C:\Nitish\ClaudeApps\Utilities\stock_scanner.py` — Local Python scraper (Canva & Telegram support).
- `C:\Nitish\ClaudeApps\Utilities\run_scanner.bat` — Windows launcher batch file.


### v2.3.1 - 1 Aug 2026 - Smart Dynamic Stock Extraction & automated Sectors
- **Smart Telegram Parsing**: Completely removed the hardcoded `COMMON_TICKERS` list requirement for discovering stocks. The `stock_scanner.py` scraper now extracts stocks dynamically from *any* Telegram channel using three robust methods:
  - **Hyperlink Extraction:** Extracts the stock ticker flawlessly from TradingView anchor tags.
  - **Header Structure Extraction:** Extracts the stock ticker from setup headers like "POSITIONAL RESEARCH" or "SWING TRADE".
  - **Cashtag Extraction:** Matches `$TICKER` or `#TICKER` format in messages containing trade setup keywords.
- **Automated Sector Backfilling (`yfinance`)**: For dynamically discovered stocks, the scraper now automatically calls the Yahoo Finance API (via `yfinance`) to instantly fetch and map the official sector/industry into the database.
  - **Advanced Text Extraction**: The parser smartly captures the full company phrase before the text "Looks Good" and handles extraction of parenthesized tickers (e.g. SML MAHINDRA (SMLMAH)) or strips spaces for split tickers (e.g. PNB Housing -> PNBHOUSING).

### v2.3.2 — 4 Aug 2026 — Candle Checklist UI Enhancements & Run Folding
- **Active Selection Color Coding**: Selected items in the active runner now reflect their category role:
  - **Positive Decisions**: Rendered in green with green glow and checkmark (`✔`).
  - **Negative Decisions**: Rendered in red with red glow and checkmark (`✔`).
  - **Observatory**: Rendered in yellow/amber with amber glow and checkmark (`✔`).
  - Column headers in the Selected column styled with matching colored accents.
- **Previous Runs Category Tag Coloring**:
  - In the "Previous Runs" sidebar cards, category prefix labels are color-coded: `<strong style="color:var(--low)">Positive Decisions:</strong>` in green, `<strong style="color:var(--high)">Negative Decisions:</strong>` in red, and `<strong style="color:#EAB308">Observatory:</strong>` in yellow.
  - The checked item values remain clean in their standard text color for readability.
- **Collapsed Format for Unconsidered Runs**:
  - Previous runs marked as **Considered** (`consider = true`) remain expanded with the prominent green `Considered` badge.
  - Runs marked as **Not Considered** (`consider = false`) now appear in a compact **collapsed format** with a clickable summary header showing the timestamp, passed score, and `Not Considered` tag. Clicking toggles full card details, notes, and actions.
- **Master "Interesting Candle" Gatekeeper Check**:
  - Pushed the `"Is this an interesting candle?"` evaluation check outside and directly to the top of the runner as a prominent master toggle card.
  - When unchecked, the entire evaluation & action section (parallel columns, trade linking, screenshot upload, notes, and save controls) remains cleanly hidden for maximum focus.
  - When checked, the evaluation form dynamically illuminates and reveals the parallel Selected / Not Selected columns and all logging controls.
  - Automatic template filtering ensures "interesting candle" checks in existing templates are cleanly routed to the master checkbox rather than appearing duplicated inside inner lists.
- **Date Formatting for Older Runs**:
  - In the "Previous Runs" sidebar cards and linked trade modal lists, older runs now clearly show their date alongside the time (e.g. `3 Aug, 6:35 PM`), while today's runs display the concise time (e.g. `6:35 PM`).
- **Trade Taken Highlight & Glow**:
  - If a trade is executed on a candle (`Taking the trade? Yes` or linked to a trade log entry), the run card is highlighted with a vivid **illuminated cyan/blue glow**, gradient background, and a glowing **`⚡ TRADE TAKEN`** badge.

### v2.3.3 — 4 Aug 2026 — Dual Repeat Candle Timers (5m & 15m) & Milestone Alarms

A dedicated **Dual Candle Repeat Timer HUD** and **Audio Alarm Engine** for market sessions.

#### What it does
- **Top HUD Progress Bar**:
  - Positioned prominently below the template selector on the Candle Checklist tab.
  - Dual horizontal progress countdown boxes for **5-Minute** and **15-Minute** candle closes.
  - Real-time IST countdown (`MM:SS`), next candle close target time, dynamic percentage fill bar, and in-bar quick mute buttons (`🔊`/`🔇`).
- **Comprehensive Settings Panel** (inside Settings tab):
  - **Active Days Selector**: Interactive day pills (Mon–Sun) to control operational market days.
  - **Operating Session Hours**: Configurable `From Time` and `To Time` (default: `09:15` to `15:30` IST).
  - **Anchor/Sync Time**: Synchronizes countdown calculations precisely with market open.
  - **Custom Tone Synthesizer**: Choose distinct audio alerts (*Melodic Chime*, *Radar Sonar*, *Resonant Bell*, *Digital Beep*) with instant `▶ Test` previews.
  - **⭐ Special Time Notifications**: Configure custom milestone timestamps (e.g. `09:15 AM`, `10:00 AM`, `03:00 PM`) with dedicated Grand Harmonic Chord sound alerts and dynamic add/remove tags.
  - **Cloud Sync**: All timer settings, active days, sound preferences, and special times are persisted directly in Firebase Firestore.
- **Synthesized Audio Engine**:
  - Offline-capable Web Audio API synthesizer (`js/utils/audio.js`) requiring zero external audio file downloads.

#### New files added
- `js/services/candleTimers.js` — Firestore persistence layer for timer configurations.
- `js/ui/candleTimers.js` — Countdown loop controller, HUD DOM binder, and Settings UI manager.
- `js/utils/audio.js` — Web Audio API multi-frequency sound synthesizer.

### v2.3.5 — 5 Aug 2026 — Live Alerts: Chart Screenshot Previews, Vision AI Levels & Fullscreen Lightbox

Enhanced **Live TV Alerts** webhook handler (`/api/tvWebhook`) and alert notification UI (`tvNotifications.js`) to support embedded chart screenshots, vision-extracted price levels, setup insights, and fullscreen zoom modals.

#### What it does
- **Embedded Chart Screenshot Previews**:
  - Automatically captures and embeds compressed chart screenshots sent via webhooks/MTProto workers directly into alert notification cards.
  - Interactive thumbnail preview with clean header tag.
- **Fullscreen Image Lightbox**:
  - Clicking any chart screenshot opens an overlay modal with high-res zoom view and close controls.
- **Dynamic Trade Level Badges (Entry, SL, TP, R:R)**:
  - **Entry Price**: Prominent blue pill badge.
  - **Stop Loss (SL)**: Red risk pill.
  - **Take Profit (TP / Targets)**: Green target pill.
  - **Risk-to-Reward (R:R)**: Real-time calculated ratio badge (e.g. `🎯 R:R 1:1.8`).
- **AI Setup Insight Box**:
  - Highlighted golden insight card summarizing technical reasoning, direction, and trade parameters.
- **Automatic 4:00 PM IST Previous Day Alert Cleanup**:
  - Automatically purges all previous day alert notifications at 4:00 PM (16:00 IST) market wrap-up.
  - Keeps the live alert feed focused on today's active trading session while maintaining background garbage collection on both client and webhook endpoints.
- **Updated Cloud & Mobile Worker**:
  - Added Google Gemini 2.0 Flash Vision and Groq 90B Vision fallback in `telegram_cloud_worker/worker.py` for reading TradingView mobile position tools automatically.

### v2.3.6 — 5 Aug 2026 — Levels Tab: 5-Minute First Candle In / Out Reaction Analysis (Upstox Feed)

Added an automated intraday reaction checker to the **Levels Tab** that evaluates 5-minute Nifty 50 candle interactions for any selected date against all marked price levels and zones.

#### What it does
- **Top Reaction Toolbar**:
  - Quick Date Picker defaulting to today's date in IST.
  - Action trigger: `🔍 Check First Candle In/Out`.
- **Automated 5-Minute Candle Aggregation (`/api/niftyCandles`)**:
  - Pulls public 1-minute historical/intraday candles from Upstox and aggregates them into 75 standard 5-minute candles (`09:15` to `15:30` IST).
  - Works seamlessly with zero authentication requirement.
- **Comprehensive Reaction Pop-up Modal**:
  - **🟢 First Candle IN**:
    - Exact timestamp (e.g. `09:50 AM IST`).
    - Approach direction (*Pullback/Drop from Above* vs *Rally/Push from Below*).
    - Touch classification (*Body Entry* vs *Wick Sweep / Pin*).
    - Detailed 5m candle OHLC metrics.
  - **🔴 First Candle OUT**:
    - Exact resolution timestamp (e.g. `09:55 AM IST`).
    - Exit direction (*Broke Out Above 🟢* or *Broke Down Below 🔴*).
    - Exit candle Close & OHLC metrics.
  - **💤 Untouched Status**:
    - Clear indicator if price never entered or reached the marked level during the session, comparing with the day's high/low range.
  - **Plan Context**: Displays planned bias badge, expected behavior, and configured TP/SL targets side-by-side.

#### New files added
- `api/niftyCandles.js` — Upstox 1m to 5m candle aggregation serverless API.

### v2.3.7 — 5 Aug 2026 — Levels Tab: Channel Source Tags, EOD Outcome Reviewer & Performance Scorecard

Added channel source tagging, end-of-day level performance reviewing, and a real-time Worked vs. Failed ratio scorecard table to the **Levels Tab**.

#### What it does
- **Channel / Source Tagging on Every Level Card**:
  - Distinct short source pill (e.g. `BT` for Bengal Trader, `AK` for Ashish Kyal, `SM` for Stock Marketed, `PR` for Power of Stocks, `AT` for Art of Trading, `Self`).
  - Quick channel tag pills in the "Plan a Trade" creation form.
  - Fully editable inline by clicking the source badge on any level card.
  - Highlighted on the Visual Chart Map and First Candle In/Out reaction modal.
- **End-of-Day Outcome Review Mechanism**:
  - Interactive 3-state toggle buttons on each level tile: `[ ✅ Worked ]`, `[ ❌ Failed ]`, `[ ⚪ NA ]`.
  - Visual card states: glowing emerald border for *Worked*, rose red border for *Failed*, neutral for *NA*.
  - Outcome buttons are also accessible directly inside the First Candle In/Out reaction modal for quick reviewing while inspecting price action.
  - Automatically persisted in `localStorage` and synced with memory.
- **Daily Forecast Performance Scorecard Table**:
  - Positioned right below the mapped levels list.
  - Groups performance metrics per channel source (`BT`, `AK`, `SM`, etc.) and calculates an **OVERALL / TOTAL** row.
  - Displays:
    - **Worked (W)** count.
    - **Failed (F)** count.
    - **W : F Ratio** (e.g. `3 : 1`, `5 : 0`).
    - **Win Rate %** with color-coded pills (Green for ≥60%, Amber for 40-59%, Red for <40%).
    - **NA / Ignored** count (untested/untouched levels excluded from win rate calculations).
  - Updates in real-time as you mark predictions.

### v2.3.8 — 5 Aug 2026 — Levels Tab: Multi-Day Persistent Scorecard History

Decoupled the EOD Performance Scorecard from daily trade plan level clears, allowing historical channel win rates to accumulate across days while keeping individual daily plans cleanable.

#### What it does
- **Persistent Multi-Day Tracking**:
| `js/dom.js` | Exported `viewLevels` DOM reference |
| `js/ui/common.js` | Tab switching logic for Levels view |
| `app.js` | Imports `js/ui/levels.js` |

#### Telegram Notification Reliability Fix
Fixed intermittent Telegram notification drops on Vercel. The `sendTelegramNotification()` call in `sequenceEngine.js` was fire-and-forget (`.catch()` only, not `await`ed). On Vercel serverless functions, this meant the function context could freeze/terminate before the Telegram HTTP request completed, silently dropping the notification. Now properly `await`ed so the Telegram API call always completes before the function exits.

### v2.2.2 — 31 Jul 2026 — Automated Daily Plan Push
- Added auto-loading logic to `levels.js` to automatically fetch daily trade plans injected from local AI scripts via `js/data/daily_plan.js`.
- Ignored `daily_plan.js` in Git to keep data pushes strictly local and prevent version history pollution.

### v2.2.1 — 31 Jul 2026 — Alert Parser Fix & Trigger Log Grouping

#### Smart Symbol Detection for TradingView Native Alerts
TradingView's built-in crossing/price alerts use the format `XAUUSD, 5 Crossing Up price 4091.250 in 2026-07-30T13:35:00Z TF`. The old parser misidentified the ISO date string (`2026-07-30T13`) as the symbol because the `in` keyword in the fallback regex matched the datetime. Three fixes applied:
- **New TradingView native format detector** — dedicated regex catches `SYMBOL, TF condition price PRICE in DATETIME` immediately
- **ISO date guard** — `isIsoDateLike()` rejects any string starting with `YYYY-MM` from being treated as a symbol
- **Keyword-as-symbol fallback** — if the first token looks like a symbol (e.g. `XAUUSD,`), strips the comma and uses it
- Also strips trailing commas (not just colons) from the keyword token

#### Trigger Logs Grouped by Date → Symbol
The Trigger Logs section now groups entries by date (IST), then by symbol within each date:
- **Today** is always expanded by default, with a blue accent border and "· Today" label
- **Previous days** are collapsed — click to expand
- **Symbol sub-headers** appear within each date when there are multiple symbols on the same day
- Each card retains full functionality (outcome dropdown, notes, delete)

### v2.3.0 — 1 Aug 2026 — Stocks Tab & Automated Canva Scanner

A new **Stocks** tab to manage and track stock setups scanned from Canva reports.

#### What it does
- **Stocks Dashboard** — A premium, responsive layout showcasing stock names, tickers, summaries, date, source, and timeframe.
- **Zero-Manual-Step Ingestion** — AI scans the Canva presentation and writes to `js/data/scanned_stocks.js`. When the app loads (locally or on Vercel), it automatically syncs any new entries directly into Firestore under `/users/{userId}/stocks`.
- **Compound Database Keys** — Uses `TICKER_dateOfRun` (e.g. `SOLARINDS_2026-07-26`) as the document key to allow scanning the same stock on multiple dates while updating/merging data for the same day.
- **Premium Table UI** — Built custom visual badges:
  - Clickable TradingView badges (`📊 TV` link button).
  - Timeframe status pills (blue for Daily, purple for Weekly).
  - Traded status indicator badges (glowing green for Yes, dim grey for No).
- **Inline Editing** — Every field is editable inline and updates Firestore immediately on blur/change. Ticker and Sector fields are now clean text hyperlinks that open TradingView; simply double-click them to enter edit mode.
- **Sorting & Grouping** — Group entries dynamically by **Source** or **Date of Run**, and sort them alphabetically by **Stock Name** or by **Date of Run** (newest first). **Defaults to Date of Run (Descending)**.
- **Bulk Operations** — Select multiple rows via checkboxes and delete them instantly via the Delete Selected button.
- **Interactive Table Headers** — Click directly on column headers (Stock Name, Date, TF, Traded) to toggle sort order, or click **Source** to toggle grouping. Active sorting/grouping shows directional arrow indicators (`▲`/`▼`/`📁`) highlighted in active blue.
- **Watchlist Copying** — Added **Copy Delta** (latest run date) and **Copy Full** buttons to instantly copy formatted exchange-prefixed tickers (`NSE:TICKER` or `BSE:TICKER`) to your clipboard for bulk copy-pasting into TradingView.
- **Timeline Prepending & Highlighting** — Daily scanner runs prepend updates chronologically at the top of the summary text (e.g. `[Date] Update Text`). Updated stocks get a soft row highlight that automatically clears when clicked/viewed.
- **Tab Layout & Overlap Fixes** — Prevented tab button overlap by shortening names (e.g., `Candle`, `TV Alerts`) and changing nav styling from `flex: 1` to `flex: 0 0 auto` with increased horizontal spacing to enable horizontal scrolling on small screens.
- **Local Scanner Script** — Created `stock_scanner.py` and `run_scanner.bat` inside the `C:\Nitish\ClaudeApps\Utilities\` directory. Supports scanning both Canva presentation URLs and public Telegram channel preview widgets (`t.me/s/...`).
- **Telegram Channel Source Mapping** — The scanner extracts the exact Telegram channel name from the URL (e.g., `EquiAlpha_stocks`) and assigns it directly to the stock's "Source" metadata field.
- **SSL Bypass Support** — Configured unverified SSL contexts for the Python request engine to avoid Windows security cert verification halts on local networks.

#### New files added
- `js/services/stocks.js` — Firestore operations (snapshot subscriptions, batch inserts, updates, deletions).
- `js/ui/stocks.js` — Rendering, group/sort managers, and inline edit logic.
- `js/data/scanned_stocks.js` — Scanned stocks JSON data structure.
- `C:\Nitish\ClaudeApps\Utilities\stock_scanner.py` — Local Python scraper (Canva & Telegram support).
- `C:\Nitish\ClaudeApps\Utilities\run_scanner.bat` — Windows launcher batch file.


### v2.3.1 - 1 Aug 2026 - Smart Dynamic Stock Extraction & automated Sectors
- **Smart Telegram Parsing**: Completely removed the hardcoded `COMMON_TICKERS` list requirement for discovering stocks. The `stock_scanner.py` scraper now extracts stocks dynamically from *any* Telegram channel using three robust methods:
  - **Hyperlink Extraction:** Extracts the stock ticker flawlessly from TradingView anchor tags.
  - **Header Structure Extraction:** Extracts the stock ticker from setup headers like "POSITIONAL RESEARCH" or "SWING TRADE".
  - **Cashtag Extraction:** Matches `$TICKER` or `#TICKER` format in messages containing trade setup keywords.
- **Automated Sector Backfilling (`yfinance`)**: For dynamically discovered stocks, the scraper now automatically calls the Yahoo Finance API (via `yfinance`) to instantly fetch and map the official sector/industry into the database.
  - **Advanced Text Extraction**: The parser smartly captures the full company phrase before the text "Looks Good" and handles extraction of parenthesized tickers (e.g. SML MAHINDRA (SMLMAH)) or strips spaces for split tickers (e.g. PNB Housing -> PNBHOUSING).

### v2.3.2 — 4 Aug 2026 — Candle Checklist UI Enhancements & Run Folding
- **Active Selection Color Coding**: Selected items in the active runner now reflect their category role:
  - **Positive Decisions**: Rendered in green with green glow and checkmark (`✔`).
  - **Negative Decisions**: Rendered in red with red glow and checkmark (`✔`).
  - **Observatory**: Rendered in yellow/amber with amber glow and checkmark (`✔`).
  - Column headers in the Selected column styled with matching colored accents.
- **Previous Runs Category Tag Coloring**:
  - In the "Previous Runs" sidebar cards, category prefix labels are color-coded: `<strong style="color:var(--low)">Positive Decisions:</strong>` in green, `<strong style="color:var(--high)">Negative Decisions:</strong>` in red, and `<strong style="color:#EAB308">Observatory:</strong>` in yellow.
  - The checked item values remain clean in their standard text color for readability.
- **Collapsed Format for Unconsidered Runs**:
  - Previous runs marked as **Considered** (`consider = true`) remain expanded with the prominent green `Considered` badge.
  - Runs marked as **Not Considered** (`consider = false`) now appear in a compact **collapsed format** with a clickable summary header showing the timestamp, passed score, and `Not Considered` tag. Clicking toggles full card details, notes, and actions.
- **Master "Interesting Candle" Gatekeeper Check**:
  - Pushed the `"Is this an interesting candle?"` evaluation check outside and directly to the top of the runner as a prominent master toggle card.
  - When unchecked, the entire evaluation & action section (parallel columns, trade linking, screenshot upload, notes, and save controls) remains cleanly hidden for maximum focus.
  - When checked, the evaluation form dynamically illuminates and reveals the parallel Selected / Not Selected columns and all logging controls.
  - Automatic template filtering ensures "interesting candle" checks in existing templates are cleanly routed to the master checkbox rather than appearing duplicated inside inner lists.
- **Date Formatting for Older Runs**:
  - In the "Previous Runs" sidebar cards and linked trade modal lists, older runs now clearly show their date alongside the time (e.g. `3 Aug, 6:35 PM`), while today's runs display the concise time (e.g. `6:35 PM`).
- **Trade Taken Highlight & Glow**:
  - If a trade is executed on a candle (`Taking the trade? Yes` or linked to a trade log entry), the run card is highlighted with a vivid **illuminated cyan/blue glow**, gradient background, and a glowing **`⚡ TRADE TAKEN`** badge.

### v2.3.3 — 4 Aug 2026 — Dual Repeat Candle Timers (5m & 15m) & Milestone Alarms

A dedicated **Dual Candle Repeat Timer HUD** and **Audio Alarm Engine** for market sessions.

#### What it does
- **Top HUD Progress Bar**:
  - Positioned prominently below the template selector on the Candle Checklist tab.
  - Dual horizontal progress countdown boxes for **5-Minute** and **15-Minute** candle closes.
  - Real-time IST countdown (`MM:SS`), next candle close target time, dynamic percentage fill bar, and in-bar quick mute buttons (`🔊`/`🔇`).
- **Comprehensive Settings Panel** (inside Settings tab):
  - **Active Days Selector**: Interactive day pills (Mon–Sun) to control operational market days.
  - **Operating Session Hours**: Configurable `From Time` and `To Time` (default: `09:15` to `15:30` IST).
  - **Anchor/Sync Time**: Synchronizes countdown calculations precisely with market open.
  - **Custom Tone Synthesizer**: Choose distinct audio alerts (*Melodic Chime*, *Radar Sonar*, *Resonant Bell*, *Digital Beep*) with instant `▶ Test` previews.
  - **⭐ Special Time Notifications**: Configure custom milestone timestamps (e.g. `09:15 AM`, `10:00 AM`, `03:00 PM`) with dedicated Grand Harmonic Chord sound alerts and dynamic add/remove tags.
  - **Cloud Sync**: All timer settings, active days, sound preferences, and special times are persisted directly in Firebase Firestore.
- **Synthesized Audio Engine**:
  - Offline-capable Web Audio API synthesizer (`js/utils/audio.js`) requiring zero external audio file downloads.

#### New files added
- `js/services/candleTimers.js` — Firestore persistence layer for timer configurations.
- `js/ui/candleTimers.js` — Countdown loop controller, HUD DOM binder, and Settings UI manager.
- `js/utils/audio.js` — Web Audio API multi-frequency sound synthesizer.

### v2.3.5 — 5 Aug 2026 — Live Alerts: Chart Screenshot Previews, Vision AI Levels & Fullscreen Lightbox

Enhanced **Live TV Alerts** webhook handler (`/api/tvWebhook`) and alert notification UI (`tvNotifications.js`) to support embedded chart screenshots, vision-extracted price levels, setup insights, and fullscreen zoom modals.

#### What it does
- **Embedded Chart Screenshot Previews**:
  - Automatically captures and embeds compressed chart screenshots sent via webhooks/MTProto workers directly into alert notification cards.
  - Interactive thumbnail preview with clean header tag.
- **Fullscreen Image Lightbox**:
  - Clicking any chart screenshot opens an overlay modal with high-res zoom view and close controls.
- **Dynamic Trade Level Badges (Entry, SL, TP, R:R)**:
  - **Entry Price**: Prominent blue pill badge.
  - **Stop Loss (SL)**: Red risk pill.
  - **Take Profit (TP / Targets)**: Green target pill.
  - **Risk-to-Reward (R:R)**: Real-time calculated ratio badge (e.g. `🎯 R:R 1:1.8`).
- **AI Setup Insight Box**:
  - Highlighted golden insight card summarizing technical reasoning, direction, and trade parameters.
- **Automatic 4:00 PM IST Previous Day Alert Cleanup**:
  - Automatically purges all previous day alert notifications at 4:00 PM (16:00 IST) market wrap-up.
  - Keeps the live alert feed focused on today's active trading session while maintaining background garbage collection on both client and webhook endpoints.
- **Updated Cloud & Mobile Worker**:
  - Added Google Gemini 2.0 Flash Vision and Groq 90B Vision fallback in `telegram_cloud_worker/worker.py` for reading TradingView mobile position tools automatically.

### v2.3.6 — 5 Aug 2026 — Levels Tab: 5-Minute First Candle In / Out Reaction Analysis (Upstox Feed)

Added an automated intraday reaction checker to the **Levels Tab** that evaluates 5-minute Nifty 50 candle interactions for any selected date against all marked price levels and zones.

#### What it does
- **Top Reaction Toolbar**:
  - Quick Date Picker defaulting to today's date in IST.
  - Action trigger: `🔍 Check First Candle In/Out`.
- **Automated 5-Minute Candle Aggregation (`/api/niftyCandles`)**:
  - Pulls public 1-minute historical/intraday candles from Upstox and aggregates them into 75 standard 5-minute candles (`09:15` to `15:30` IST).
  - Works seamlessly with zero authentication requirement.
- **Comprehensive Reaction Pop-up Modal**:
  - **🟢 First Candle IN**:
    - Exact timestamp (e.g. `09:50 AM IST`).
    - Approach direction (*Pullback/Drop from Above* vs *Rally/Push from Below*).
    - Touch classification (*Body Entry* vs *Wick Sweep / Pin*).
    - Detailed 5m candle OHLC metrics.
  - **🔴 First Candle OUT**:
    - Exact resolution timestamp (e.g. `09:55 AM IST`).
    - Exit direction (*Broke Out Above 🟢* or *Broke Down Below 🔴*).
    - Exit candle Close & OHLC metrics.
  - **💤 Untouched Status**:
    - Clear indicator if price never entered or reached the marked level during the session, comparing with the day's high/low range.
  - **Plan Context**: Displays planned bias badge, expected behavior, and configured TP/SL targets side-by-side.

#### New files added
- `api/niftyCandles.js` — Upstox 1m to 5m candle aggregation serverless API.

### v2.3.7 — 5 Aug 2026 — Levels Tab: Channel Source Tags, EOD Outcome Reviewer & Performance Scorecard

Added channel source tagging, end-of-day level performance reviewing, and a real-time Worked vs. Failed ratio scorecard table to the **Levels Tab**.

#### What it does
- **Channel / Source Tagging on Every Level Card**:
  - Distinct short source pill (e.g. `BT` for Bengal Trader, `AK` for Ashish Kyal, `SM` for Stock Marketed, `PR` for Power of Stocks, `AT` for Art of Trading, `Self`).
  - Quick channel tag pills in the "Plan a Trade" creation form.
  - Fully editable inline by clicking the source badge on any level card.
  - Highlighted on the Visual Chart Map and First Candle In/Out reaction modal.
- **End-of-Day Outcome Review Mechanism**:
  - Interactive 3-state toggle buttons on each level tile: `[ ✅ Worked ]`, `[ ❌ Failed ]`, `[ ⚪ NA ]`.
  - Visual card states: glowing emerald border for *Worked*, rose red border for *Failed*, neutral for *NA*.
  - Outcome buttons are also accessible directly inside the First Candle In/Out reaction modal for quick reviewing while inspecting price action.
  - Automatically persisted in `localStorage` and synced with memory.
- **Daily Forecast Performance Scorecard Table**:
  - Positioned right below the mapped levels list.
  - Groups performance metrics per channel source (`BT`, `AK`, `SM`, etc.) and calculates an **OVERALL / TOTAL** row.
  - Displays:
    - **Worked (W)** count.
    - **Failed (F)** count.
    - **W : F Ratio** (e.g. `3 : 1`, `5 : 0`).
    - **Win Rate %** with color-coded pills (Green for ≥60%, Amber for 40-59%, Red for <40%).
    - **NA / Ignored** count (untested/untouched levels excluded from win rate calculations).
  - Updates in real-time as you mark predictions.

### v2.3.8 — 5 Aug 2026 — Levels Tab: Multi-Day Persistent Scorecard History

Decoupled the EOD Performance Scorecard from daily trade plan level clears, allowing historical channel win rates to accumulate across days while keeping individual daily plans cleanable.

#### What it does
- **Persistent Multi-Day Tracking**:
  - Scorecard stats persist across days in dedicated local storage (`levelsScorecardHistory` & `levelsLoggedReviews`).
  - Each source channel (`BT`, `AK`, `SM`, `PR`, etc.) maintains a single cumulative entry recording all past evaluated predictions.
- **Independent "Clear All Levels" vs. "Reset Stats"**:
  - Tapping **Clear All** on the Mapped Levels panel clears only the temporary daily plan cards without wiping historical source statistics.
  - Added a dedicated **Reset Stats** button in the Scorecard header for when you explicitly wish to start fresh with a clean slate across all channels.
- **Smart Audit Log**:
  - Re-evaluating or modifying level sources automatically adjusts and recalculates source balances without duplicate counts.

### v2.3.9 — 5 Aug 2026 — Interactive Visual Map & Live Candle Alerts Listener

Re-architected the Levels visual chart to be fully interactive and implemented a real-time background listener to alert you on active market moves.

#### What it does
- **Live Background Listener for First Candle In/Out**:
  - A new toggle switch `🔴 Live Alerts Off / 🟢 Live Alerts On` in the Intraday Reaction toolbar.
  - Silently polls the Upstox Intraday API every 60 seconds while the market is open (09:15 - 15:30 IST) to fetch 1m/5m candles.
  - Automatically evaluates the live price against your daily trade plan levels.
  - Triggers HTML5 native push notifications (e.g., "🚨 Level Entry: Nifty entered Bank Nifty Support Zone") the exact minute the level is touched.
  - Tracks `alertedLevels` state to prevent duplicate notification spam for the same level during the day.
- **Interactive Chart Annotations**:
  - The Visual Chart Map now features clickable interactive buttons directly on the chart labels for marking outcomes (`Worked`, `Failed`, `NA`).
  - Bi-directional sync: Clicking an outcome on the visual chart instantly updates the corresponding level card in the list, recalibrates the Scorecard stats, and updates visual borders.
- **Mobile Responsive Enhancements**:
  - `max-width: calc(100vw - 140px)` constraints and horizontal `overflow-x: auto` scrolling added to the chart wrapper to ensure level annotations do not clip or misalign on narrow mobile screens.
- **Always-Visible Standalone Scorecard**:
  - Extracted the EOD Performance Scorecard outside of the collapsible wrapper, ensuring it remains permanently visible on the dashboard regardless of whether the form or level list is collapsed.
- **TV Alerts Auto-Cleanup & Grouping**:
  - Re-architected `tvNotifications.js` to group notifications by `Date` and then `Symbol` for easier management.
  - Implemented batch delete capabilities (`🗑️ Clear` button) per date group.

### v2.3.10 — 8 Aug 2026 — Telegram Worker Fixes & Raw Message Display

- **Raw Message Priority**: Updated `tvNotifications.js` so that for Telegram source alerts, the actual channel message text is extracted from the `raw` field and displayed as the main notification body instead of the generic strategy name.
- **Telegram Cloud Worker Improvements**:
  - Added an infinite auto-reconnect loop to `worker.py` to seamlessly recover from network drops and Telegram server disconnects.
  - Removed restrictive message filters, allowing all text-only messages from the trusted channel to be forwarded even if they lack specific keywords.
  - Fixed a `UnicodeEncodeError` that crashed the worker in Windows CMD by forcing UTF-8 stdout reconfiguration and replacing emoji characters in logs.

### v2.3.11 — 8 Aug 2026 — Gold Buy/Sell Signal Highlighting & JSON Clean Parsing

- **Gold Buy / Sell Visual Cards**:
  - Automatically recognizes Gold Buy and Gold Sell signals from Telegram and TradingView.
  - Emphasizes Gold Buy cards with luminous emerald gradients, glowing border bars, and a `🟢 GOLD BUY` badge.
  - Emphasizes Gold Sell cards with luminous crimson gradients, glowing border bars, and a `🔴 GOLD SELL` badge.
  - Highlights trade keywords (`Gold Buy`, `Gold Sell`, `Buy`, `Sell`, `Long`, `Short`) with vibrant glowing inline badges within the message text.
- **Clean JSON Raw Message Parsing**:
  - Fixed a bug where stringified JSON metadata (e.g. `","source":"telegram"}`) trailed in the main notification message. Telegram alerts now cleanly render only the original message text.

### v2.3.12 — 9 Aug 2026 — Stocks Tab Enhancements: Column Visibility, Hiding Analyzed, and Bullet Observations

- **Analyzed Column & Toggle Filtering**:
  - Added a new `Analyzed` checkbox column to the Stocks table.
  - Added a `Hide Analyzed` toggle checkbox at the top filter bar (active by default). When a stock is marked as analyzed, it is immediately hidden from the table unless "Hide Analyzed" is unchecked.
  - Clicking the `Analyzed` header sorts the stocks list by their analyzed status.
- **Dynamic Column Visibility**:
  - Added a "⚙ Columns" dropdown button in the action bar to toggle visibility of individual columns (`Stock Name`, `Stock ID`, `Sector`, `Brief Summary`, `Date of Run`, `Source`, `TF`, `My Notes`, `Traded`, `Analyzed`).
  - Automatically calculates the correct `colspan` for grouping headers when columns are hidden.
  - Persists column visibility choices in `localStorage` to retain preferences on refresh.
- **Bullet Observations Section**:
  - Added an interactive "Observations & Rules" bullet list card at the top of the Stocks view.
  - Supports adding, inline editing, and deleting observations with real-time sync to Firestore (`users/{uid}/settings/stocks_observations`).
- **Auto-Sync Batch Update Fix**:
  - Implemented `updateStocksBatch` to commit all auto-sync modifications in a single transaction, completely resolving layout loops, page flickering, and textareas auto-resizing glitches during auto-sync runs.
- **Permanent Deduplicated Soft-Delete**:
  - Replaced hard-deletion logic in `deleteStock` and `deleteStocksBatch` with a soft-delete mechanism that flags items with `deleted: true` in Firestore.
  - Ensures the auto-sync engine remembers deleted items and does not restore them from local scan data files (`scanned_stocks.js`) on the next page reload.

### v2.3.13 — 10 Aug 2026 — Levels Tab: Synthesis of Latest Nifty & Bank Nifty Predictions

- **Synthesized Prediction Levels (`daily_plan.js`)**:
  - Integrated Nifty and Bank Nifty levels for the August 10 session from the newly downloaded analysis videos (CETA, SMU, and WAY2LA).
  - Mapped support, resistance, target levels, gaps, and daily close validation rules for each channel source.
  - Added specific Laxman Rekha breakouts and breakdown targets for Nifty, Bank Nifty, and six selected swing stocks (BEL, BSE, Canara Bank, Bank of India, Union Bank, Piramal Pharma).

### v2.3.14 — 10 Aug 2026 — Notification Reliability: Fixed Duplicate Sequence Notifications

- **Duplicate Notifications Resolution**:
  - Removed redundant Firestore subscription to `sequenceTriggerLogs` inside `js/services/tvNotifications.js` which was triggering an unstyled default browser notification at the same time as the styled PWA notification.
  - Retained the complete, styled system notification handled globally in `js/ui/sequenceRules.js` (which incorporates the application icon/badge, steps path, sound chime, in-app toast, and deduplication logic via `lastNotifiedLogId`).
  - Resolved a potential Firestore snapshot listener memory leak on authentication changes.

### v2.3.15 — 10 Aug 2026 — TV Notifications: Live Prices Floater (Nifty & XAUUSD)
- Automatic template filtering ensures "interesting candle" checks in existing templates are cleanly routed to the master checkbox rather than appearing duplicated inside inner lists.
- **Date Formatting for Older Runs**:
  - In the "Previous Runs" sidebar cards and linked trade modal lists, older runs now clearly show their date alongside the time (e.g. `3 Aug, 6:35 PM`), while today's runs display the concise time (e.g. `6:35 PM`).
- **Trade Taken Highlight & Glow**:
  - If a trade is executed on a candle (`Taking the trade? Yes` or linked to a trade log entry), the run card is highlighted with a vivid **illuminated cyan/blue glow**, gradient background, and a glowing **`⚡ TRADE TAKEN`** badge.

### v2.3.3 — 4 Aug 2026 — Dual Repeat Candle Timers (5m & 15m) & Milestone Alarms

A dedicated **Dual Candle Repeat Timer HUD** and **Audio Alarm Engine** for market sessions.

#### What it does
- **Top HUD Progress Bar**:
  - Positioned prominently below the template selector on the Candle Checklist tab.
  - Dual horizontal progress countdown boxes for **5-Minute** and **15-Minute** candle closes.
  - Real-time IST countdown (`MM:SS`), next candle close target time, dynamic percentage fill bar, and in-bar quick mute buttons (`🔊`/`🔇`).
- **Comprehensive Settings Panel** (inside Settings tab):
  - **Active Days Selector**: Interactive day pills (Mon–Sun) to control operational market days.
  - **Operating Session Hours**: Configurable `From Time` and `To Time` (default: `09:15` to `15:30` IST).
  - **Anchor/Sync Time**: Synchronizes countdown calculations precisely with market open.
  - **Custom Tone Synthesizer**: Choose distinct audio alerts (*Melodic Chime*, *Radar Sonar*, *Resonant Bell*, *Digital Beep*) with instant `▶ Test` previews.
  - **⭐ Special Time Notifications**: Configure custom milestone timestamps (e.g. `09:15 AM`, `10:00 AM`, `03:00 PM`) with dedicated Grand Harmonic Chord sound alerts and dynamic add/remove tags.
  - **Cloud Sync**: All timer settings, active days, sound preferences, and special times are persisted directly in Firebase Firestore.
- **Synthesized Audio Engine**:
  - Offline-capable Web Audio API synthesizer (`js/utils/audio.js`) requiring zero external audio file downloads.

#### New files added
- `js/services/candleTimers.js` — Firestore persistence layer for timer configurations.
- `js/ui/candleTimers.js` — Countdown loop controller, HUD DOM binder, and Settings UI manager.
- `js/utils/audio.js` — Web Audio API multi-frequency sound synthesizer.

### v2.3.5 — 5 Aug 2026 — Live Alerts: Chart Screenshot Previews, Vision AI Levels & Fullscreen Lightbox

Enhanced **Live TV Alerts** webhook handler (`/api/tvWebhook`) and alert notification UI (`tvNotifications.js`) to support embedded chart screenshots, vision-extracted price levels, setup insights, and fullscreen zoom modals.

#### What it does
- **Embedded Chart Screenshot Previews**:
  - Automatically captures and embeds compressed chart screenshots sent via webhooks/MTProto workers directly into alert notification cards.
  - Interactive thumbnail preview with clean header tag.
- **Fullscreen Image Lightbox**:
  - Clicking any chart screenshot opens an overlay modal with high-res zoom view and close controls.
- **Dynamic Trade Level Badges (Entry, SL, TP, R:R)**:
  - **Entry Price**: Prominent blue pill badge.
  - **Stop Loss (SL)**: Red risk pill.
  - **Take Profit (TP / Targets)**: Green target pill.
  - **Risk-to-Reward (R:R)**: Real-time calculated ratio badge (e.g. `🎯 R:R 1:1.8`).
- **AI Setup Insight Box**:
  - Highlighted golden insight card summarizing technical reasoning, direction, and trade parameters.
- **Automatic 4:00 PM IST Previous Day Alert Cleanup**:
  - Automatically purges all previous day alert notifications at 4:00 PM (16:00 IST) market wrap-up.
  - Keeps the live alert feed focused on today's active trading session while maintaining background garbage collection on both client and webhook endpoints.
- **Updated Cloud & Mobile Worker**:
  - Added Google Gemini 2.0 Flash Vision and Groq 90B Vision fallback in `telegram_cloud_worker/worker.py` for reading TradingView mobile position tools automatically.

### v2.3.6 — 5 Aug 2026 — Levels Tab: 5-Minute First Candle In / Out Reaction Analysis (Upstox Feed)

Added an automated intraday reaction checker to the **Levels Tab** that evaluates 5-minute Nifty 50 candle interactions for any selected date against all marked price levels and zones.

#### What it does
- **Top Reaction Toolbar**:
  - Quick Date Picker defaulting to today's date in IST.
  - Action trigger: `🔍 Check First Candle In/Out`.
- **Automated 5-Minute Candle Aggregation (`/api/niftyCandles`)**:
  - Pulls public 1-minute historical/intraday candles from Upstox and aggregates them into 75 standard 5-minute candles (`09:15` to `15:30` IST).
  - Works seamlessly with zero authentication requirement.
- **Comprehensive Reaction Pop-up Modal**:
  - **🟢 First Candle IN**:
    - Exact timestamp (e.g. `09:50 AM IST`).
    - Approach direction (*Pullback/Drop from Above* vs *Rally/Push from Below*).
    - Touch classification (*Body Entry* vs *Wick Sweep / Pin*).
    - Detailed 5m candle OHLC metrics.
  - **🔴 First Candle OUT**:
    - Exact resolution timestamp (e.g. `09:55 AM IST`).
    - Exit direction (*Broke Out Above 🟢* or *Broke Down Below 🔴*).
    - Exit candle Close & OHLC metrics.
  - **💤 Untouched Status**:
    - Clear indicator if price never entered or reached the marked level during the session, comparing with the day's high/low range.
  - **Plan Context**: Displays planned bias badge, expected behavior, and configured TP/SL targets side-by-side.

#### New files added
- `api/niftyCandles.js` — Upstox 1m to 5m candle aggregation serverless API.

### v2.3.7 — 5 Aug 2026 — Levels Tab: Channel Source Tags, EOD Outcome Reviewer & Performance Scorecard

Added channel source tagging, end-of-day level performance reviewing, and a real-time Worked vs. Failed ratio scorecard table to the **Levels Tab**.

#### What it does
- **Channel / Source Tagging on Every Level Card**:
  - Distinct short source pill (e.g. `BT` for Bengal Trader, `AK` for Ashish Kyal, `SM` for Stock Marketed, `PR` for Power of Stocks, `AT` for Art of Trading, `Self`).
  - Quick channel tag pills in the "Plan a Trade" creation form.
  - Fully editable inline by clicking the source badge on any level card.
  - Highlighted on the Visual Chart Map and First Candle In/Out reaction modal.
- **End-of-Day Outcome Review Mechanism**:
  - Interactive 3-state toggle buttons on each level tile: `[ ✅ Worked ]`, `[ ❌ Failed ]`, `[ ⚪ NA ]`.
  - Visual card states: glowing emerald border for *Worked*, rose red border for *Failed*, neutral for *NA*.
  - Outcome buttons are also accessible directly inside the First Candle In/Out reaction modal for quick reviewing while inspecting price action.
  - Automatically persisted in `localStorage` and synced with memory.
- **Daily Forecast Performance Scorecard Table**:
  - Positioned right below the mapped levels list.
  - Groups performance metrics per channel source (`BT`, `AK`, `SM`, etc.) and calculates an **OVERALL / TOTAL** row.
  - Displays:
    - **Worked (W)** count.
    - **Failed (F)** count.
    - **W : F Ratio** (e.g. `3 : 1`, `5 : 0`).
    - **Win Rate %** with color-coded pills (Green for ≥60%, Amber for 40-59%, Red for <40%).
    - **NA / Ignored** count (untested/untouched levels excluded from win rate calculations).
  - Updates in real-time as you mark predictions.

### v2.3.8 — 5 Aug 2026 — Levels Tab: Multi-Day Persistent Scorecard History

Decoupled the EOD Performance Scorecard from daily trade plan level clears, allowing historical channel win rates to accumulate across days while keeping individual daily plans cleanable.

#### What it does
- **Persistent Multi-Day Tracking**:
  - Scorecard stats persist across days in dedicated local storage (`levelsScorecardHistory` & `levelsLoggedReviews`).
  - Each source channel (`BT`, `AK`, `SM`, `PR`, etc.) maintains a single cumulative entry recording all past evaluated predictions.
- **Independent "Clear All Levels" vs. "Reset Stats"**:
  - Tapping **Clear All** on the Mapped Levels panel clears only the temporary daily plan cards without wiping historical source statistics.
  - Added a dedicated **Reset Stats** button in the Scorecard header for when you explicitly wish to start fresh with a clean slate across all channels.
- **Smart Audit Log**:
  - Re-evaluating or modifying level sources automatically adjusts and recalculates source balances without duplicate counts.

### v2.3.9 — 5 Aug 2026 — Interactive Visual Map & Live Candle Alerts Listener

Re-architected the Levels visual chart to be fully interactive and implemented a real-time background listener to alert you on active market moves.

#### What it does
- **Live Background Listener for First Candle In/Out**:
  - A new toggle switch `🔴 Live Alerts Off / 🟢 Live Alerts On` in the Intraday Reaction toolbar.
  - Silently polls the Upstox Intraday API every 60 seconds while the market is open (09:15 - 15:30 IST) to fetch 1m/5m candles.
  - Automatically evaluates the live price against your daily trade plan levels.
  - Triggers HTML5 native push notifications (e.g., "🚨 Level Entry: Nifty entered Bank Nifty Support Zone") the exact minute the level is touched.
  - Tracks `alertedLevels` state to prevent duplicate notification spam for the same level during the day.
- **Interactive Chart Annotations**:
  - The Visual Chart Map now features clickable interactive buttons directly on the chart labels for marking outcomes (`Worked`, `Failed`, `NA`).
  - Bi-directional sync: Clicking an outcome on the visual chart instantly updates the corresponding level card in the list, recalibrates the Scorecard stats, and updates visual borders.
- **Mobile Responsive Enhancements**:
  - `max-width: calc(100vw - 140px)` constraints and horizontal `overflow-x: auto` scrolling added to the chart wrapper to ensure level annotations do not clip or misalign on narrow mobile screens.
- **Always-Visible Standalone Scorecard**:
  - Extracted the EOD Performance Scorecard outside of the collapsible wrapper, ensuring it remains permanently visible on the dashboard regardless of whether the form or level list is collapsed.
- **TV Alerts Auto-Cleanup & Grouping**:
  - Re-architected `tvNotifications.js` to group notifications by `Date` and then `Symbol` for easier management.
  - Implemented batch delete capabilities (`🗑️ Clear` button) per date group.

### v2.3.10 — 8 Aug 2026 — Telegram Worker Fixes & Raw Message Display

- **Raw Message Priority**: Updated `tvNotifications.js` so that for Telegram source alerts, the actual channel message text is extracted from the `raw` field and displayed as the main notification body instead of the generic strategy name.
- **Telegram Cloud Worker Improvements**:
  - Added an infinite auto-reconnect loop to `worker.py` to seamlessly recover from network drops and Telegram server disconnects.
  - Removed restrictive message filters, allowing all text-only messages from the trusted channel to be forwarded even if they lack specific keywords.
  - Fixed a `UnicodeEncodeError` that crashed the worker in Windows CMD by forcing UTF-8 stdout reconfiguration and replacing emoji characters in logs.

### v2.3.11 — 8 Aug 2026 — Gold Buy/Sell Signal Highlighting & JSON Clean Parsing

- **Gold Buy / Sell Visual Cards**:
  - Automatically recognizes Gold Buy and Gold Sell signals from Telegram and TradingView.
  - Emphasizes Gold Buy cards with luminous emerald gradients, glowing border bars, and a `🟢 GOLD BUY` badge.
  - Emphasizes Gold Sell cards with luminous crimson gradients, glowing border bars, and a `🔴 GOLD SELL` badge.
  - Highlights trade keywords (`Gold Buy`, `Gold Sell`, `Buy`, `Sell`, `Long`, `Short`) with vibrant glowing inline badges within the message text.
- **Clean JSON Raw Message Parsing**:
  - Fixed a bug where stringified JSON metadata (e.g. `","source":"telegram"}`) trailed in the main notification message. Telegram alerts now cleanly render only the original message text.

### v2.3.12 — 9 Aug 2026 — Stocks Tab Enhancements: Column Visibility, Hiding Analyzed, and Bullet Observations

- **Analyzed Column & Toggle Filtering**:
  - Added a new `Analyzed` checkbox column to the Stocks table.
  - Added a `Hide Analyzed` toggle checkbox at the top filter bar (active by default). When a stock is marked as analyzed, it is immediately hidden from the table unless "Hide Analyzed" is unchecked.
  - Clicking the `Analyzed` header sorts the stocks list by their analyzed status.
- **Dynamic Column Visibility**:
  - Added a "⚙ Columns" dropdown button in the action bar to toggle visibility of individual columns (`Stock Name`, `Stock ID`, `Sector`, `Brief Summary`, `Date of Run`, `Source`, `TF`, `My Notes`, `Traded`, `Analyzed`).
  - Automatically calculates the correct `colspan` for grouping headers when columns are hidden.
  - Persists column visibility choices in `localStorage` to retain preferences on refresh.
- **Bullet Observations Section**:
  - Added an interactive "Observations & Rules" bullet list card at the top of the Stocks view.
  - Supports adding, inline editing, and deleting observations with real-time sync to Firestore (`users/{uid}/settings/stocks_observations`).
- **Auto-Sync Batch Update Fix**:
  - Implemented `updateStocksBatch` to commit all auto-sync modifications in a single transaction, completely resolving layout loops, page flickering, and textareas auto-resizing glitches during auto-sync runs.
- **Permanent Deduplicated Soft-Delete**:
  - Replaced hard-deletion logic in `deleteStock` and `deleteStocksBatch` with a soft-delete mechanism that flags items with `deleted: true` in Firestore.
  - Ensures the auto-sync engine remembers deleted items and does not restore them from local scan data files (`scanned_stocks.js`) on the next page reload.

### v2.3.13 — 10 Aug 2026 — Levels Tab: Synthesis of Latest Nifty & Bank Nifty Predictions

- **Synthesized Prediction Levels (`daily_plan.js`)**:
  - Integrated Nifty and Bank Nifty levels for the August 10 session from the newly downloaded analysis videos (CETA, SMU, and WAY2LA).
  - Mapped support, resistance, target levels, gaps, and daily close validation rules for each channel source.
  - Added specific Laxman Rekha breakouts and breakdown targets for Nifty, Bank Nifty, and six selected swing stocks (BEL, BSE, Canara Bank, Bank of India, Union Bank, Piramal Pharma).

### v2.3.14 — 10 Aug 2026 — Notification Reliability: Fixed Duplicate Sequence Notifications

- **Duplicate Notifications Resolution**:
  - Removed redundant Firestore subscription to `sequenceTriggerLogs` inside `js/services/tvNotifications.js` which was triggering an unstyled default browser notification at the same time as the styled PWA notification.
  - Retained the complete, styled system notification handled globally in `js/ui/sequenceRules.js` (which incorporates the application icon/badge, steps path, sound chime, in-app toast, and deduplication logic via `lastNotifiedLogId`).
  - Resolved a potential Firestore snapshot listener memory leak on authentication changes.

### v2.3.15 — 10 Aug 2026 — TV Notifications: Live Prices Floater (Nifty & XAUUSD)

- **Single Floating Price Widget**:
  - Added a single draggable and minimizable live price floater for Nifty 50 and XAUUSD to the TradingView Notifications view.
  - Implemented client-side smooth polling (every 10 seconds) that pauses automatically when the tab is in the background or the user switches to other tabs.
- **Serverless Price Proxy**:
  - Created `/api/livePrices` Vercel Serverless Function to fetch live spot prices of Nifty (via Upstox intraday and historical fallback APIs) and XAUUSD (via Swissquote BBO public quotes API).
  - Eliminates browser CORS blocks and protects client privacy.
- **Draggable & Persistent UI**:
  - Implemented smooth touch/mouse drag-and-drop mechanics.
  - Automatically saves the widget's screen position and minimized/maximized state to `localStorage` to preserve layout preferences across page reloads.
  - Minimized state dynamically aggregates prices into the header title (e.g. `N: 24,200 | X: 2,435`).

### v2.3.16 — 11 Aug 2026 — Expanded Card Action Badges (EXIT, CTC, SL, TP)

- **Comprehensive Action Badges & Gold Card Styling**:
  - Expanded TradingView alert card signal classification and highlighting to fully support `EXIT`, `CTC` (Cost-to-Cost / Breakeven), `SL` (Stop Loss), and `TP` (Take Profit) actions alongside `BUY` and `SELL`.
  - Added custom glowing signal badges for Gold alerts: `🚪 GOLD EXIT`, `⚖️ GOLD CTC`, `🛑 GOLD SL`, and `🎯 GOLD TP`.
  - Implemented luminous background gradient cards and border bars for Gold signals across all action types (`tv-card-gold-exit`, `tv-card-gold-ctc`, `tv-card-gold-sl`, `tv-card-gold-tp`).
  - Added action badges (`SL`, `TP`, `CTC`, `EXIT`) with distinct color themes for all trading alerts.
- **Enhanced Action Filtering & Plain-Text Parser**:
  - Added dedicated filter buttons (`EXIT`, `CTC`, `SL`, `TP`) to the TV Alerts pane header.
  - Updated `/api/tvWebhook` plain-text alert parser to recognize `EXIT`, `CTC`, `SL`, and `TP` keywords.
  - Enhanced inline keyword highlighting (`formatMessageWithHighlights`) to style trade action words within raw and formatted alert texts.

### v2.3.17 — 11 Aug 2026 — Daily Levels: Visual Chart Map Active Annotation Focus

- **Visual Chart Map Focus**:
  - Auto-scroll on initial load focuses strictly on active highlighted annotations (`.chart-annotation.active-level-highlight`) within the **Visual Chart Map** at the top of the view.
  - Preserved the default collapsed state of the "Mapped Levels" card list panel so it is never expanded or scrolled automatically.
- **Refresh Jump Protection**:
  - Prevented viewport jumps on periodic 1-minute Nifty price re-evaluations, preserving user scrolling position.

### v2.3.18 — 11 Aug 2026 — Daily Plan: Synthesized Nifty, Bank Nifty & Sensex Predictions

- **Synthesized Prediction Levels (`daily_plan.js`)**:
  - Integrated Nifty, Bank Nifty, and Sensex levels for the August 12 session from YouTube analysis videos (Chartking Elliott Trading Academy `CETA`, Stock Market Unlimited `SMU`, and Marketcrashguide2020 `MARKET`).
  - Mapped key breakout buy levels (Nifty 24530, Bank Nifty 57450, Sensex 78384), invalidation resistance (Nifty 24630), breakdown short triggers (Nifty 24429, Bank Nifty 57159, Sensex 78000), and Wave C minimum targets (Nifty 24328).
  - Added tactical rules: Avoid trading current expiry index options after 12:00 PM IST due to CS auction spikes/manipulation; wrap up early or switch to Crude Oil / Stock Options.

### v2.3.19 — 18 Aug 2026 — Market Summary Panel & AI Pre-Market Briefing Integration

- **Market Summary Panel (`index.html`, `js/ui/levels.js`)**:
  - Added a new collapsible "Market Summary" panel at the top of the Daily Levels tab (`#levels-summary-panel`, `#levels-summary-header`, `#levels-summary-body`).
  - Rendered by `renderSummary()` in `levels.js`, which reads from the `window.dailyPlanSummary` array in `daily_plan.js`.
  - Supports delta/appending — multiple briefing updates per day are displayed together with source badges and pre-wrapped text formatting.
  - Follows the same 4 PM IST daily cleanup rule as levels data.
- **Nifty-Only Level Extraction & Pre-Market Briefing (`daily_plan.js`)**:
  - Updated prediction workflow to extract only Nifty levels.
  - Integrated AI-sourced comprehensive Nifty pre-market briefing summary and structured technical levels (`source: "AI"`) covering market structure, supply/demand order blocks, 5-min action plan, and risk warnings for the August 18 session.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.20 — 19 Aug 2026 — AI Pre-Market Briefing & Nifty Daily Plan Synthesis

- **Synthesized AI Pre-Market Briefing & Levels (`daily_plan.js`)**:
  - Appended structured technical levels (`source: "AI"`) for the August 19 trading session: major resistance (24300–24350), immediate supply/FVG zone (24220–24250), no-trade chop range (24170–24220), immediate support shelf (24100–24136), liquidity sweep buy zone (24050–24080), and macro psychological demand (24000).
  - Appended a comprehensive Nifty pre-market briefing summary to `window.dailyPlanSummary` covering market structure after 6 consecutive red days, key levels, SMC order blocks/FVGs, 5-minute action plan with 15-minute ORB filter, extreme gap contingency rules, and risk warnings.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.21 — 21 Aug 2026 — AI Pre-Market Briefing & Nifty Daily Plan Synthesis

- **Synthesized AI Pre-Market Briefing & Levels (`daily_plan.js`)**:
  - Appended structured technical levels (`source: "AI"`) for the August 21 trading session: major resistance (24350, 24415), breakout trigger level (24275), no-trade equilibrium chop zone (24220–24265), immediate options support (24200), gap-fill discount demand POI (24183), breakdown trigger (24180), structural invalidation (24150), and macro psychological demand (24000–24047).
  - Appended a comprehensive Nifty pre-market briefing summary to `window.dailyPlanSummary` covering base-building market structure, key supply/demand levels, SMC liquidity/order blocks, 5-minute action plan with mandatory 15-minute ORB filter, extreme gap contingency plan, and option buying risk warnings.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.22 — 21 Aug 2026 — Intraday Tactical Update & Nifty Level Re-Calculation

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Re-calculated live intraday chop zone (24,210–24,260), upside breakout momentum trigger (24,285), and downside breakdown trigger (24,180) based on session price action (day's high 24,284.05 / day's low 24,184.55).
  - Appended the 5-minute tactical execution action plan and updated AI levels to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.23 — 24 Aug 2026 — AI Pre-Market Briefing & Nifty Daily Plan Synthesis

- **Synthesized AI Pre-Market Briefing & Levels (`daily_plan.js`)**:
  - Appended structured technical levels (`source: "AI"`) for the August 24 trading session: major resistance (24380–24385, 24415, 24550, 24780), critical pivot / call wall (24350), morning chop zone (24320–24365), polarity flip demand POI (24285–24300), intraday breakdown trigger (24260), key options support (24200), Friday low demand (24180–24184), structural invalidation (24150), and macro psychological demand (24000–24047, 23800).
  - Appended a comprehensive Nifty pre-market briefing summary to `window.dailyPlanSummary` covering gap-up breakout structure from positive global cues, key levels, SMC liquidity/order blocks, 5-minute action plan with mandatory 15-minute ORB filter, extreme gap contingency plan, explosive momentum zones, and option buying risk warnings.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.24 — 24 Aug 2026 — Intraday Tactical Update (10:30 AM Option Chain Mapping)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Re-calculated live intraday chop zone (24,325–24,365), upside momentum breakout zone (>24,385), and downside breakdown trigger (<24,300) based on session price action (day's high 24,384.80 / day's low 24,315.20) and active 10:30 AM option chain OI walls (24,400 Call Wall / 24,300 Put Floor).
  - Appended 5-minute tactical execution triggers (Breakout Long, Demand Sweep Long, Rejection Short, Breakdown Short) and updated AI levels to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.25 — 24 Aug 2026 — Intraday Tactical Update (Structural Invalidation >80 pts from Open)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live structural invalidation shift (>90 pts drop from day's open 24,285.05 down to 24,194.45) triggered by heavy breakdown between 10:45–11:15 AM.
  - Re-calculated live chop / no-trade zone (24,190–24,235) around the 24,200 battleground straddle box.
  - Mapped high momentum explosive flush zone (<24,180) and short-covering squeeze zone (>24,250) based on live Upstox option chain data (PCR 0.68, 24,300 CE 40.1M OI, 24,250 CE 24.5M OI).
  - Appended 5-minute tactical execution action plan and updated AI levels to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.26 — 24 Aug 2026 — Intraday Tactical Update (02:00 PM Structural Pivot Test & OI Shift)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live structural invalidation shift (-125.65 pts from day open 24,285.05 down to 24,159.40) directly testing the 24,150 multi-day macro structural pivot.
  - Re-calculated live chop / no-trade zone (24,145–24,185) around the 24,150 battleground and 24,173 breakdown retest box.
  - Mapped high momentum long unwinding flush zone (<24,145 towards 24,100/24,050) and short-covering squeeze zone (>24,185 towards 24,220/24,250) based on live Upstox option chain data (PCR 0.64, 24,300 CE 40.7M OI, 24,200 CE 33.4M OI).
  - Appended 5-minute tactical execution action plan and updated AI levels to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.27 — 24 Aug 2026 — Intraday Tactical Update (03:00 PM SSL Sweep & Closing Window Plan)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live structural invalidation shift (-110.8 pts from day open 24,285.05) following a Sell-Side Liquidity (SSL) sweep at 24,144.30 and responsive bounce back above 24,170 into the closing session.
  - Re-calculated live closing chop / no-trade zone (24,160–24,185) between the SSL sweep low bounce and the 24,185 overhead polarity shelf.
  - Mapped high momentum upside squeeze zone (>24,185 towards 24,220/24,250) and downside breakdown zone (<24,140 towards 24,100/24,050) based on live Upstox option chain data (PCR 0.69, 24,300 CE 35.4M OI, 24,200 CE 28.4M OI, 24,150 PE 13.7M OI defense).
  - Appended 5-minute tactical execution action plan and updated AI levels to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.28 — 25 Aug 2026 — Intraday Tactical Update (10:30 AM 15M ORB Breakdown Test & Option Chain Mapping)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 10:30 AM (Spot: 24,127.50, Day High: 24,198.25, Day Low: 24,115.45, 15M ORB: 24,128.85–24,198.25, Proxied Future Volume: 1.16x).
  - Re-calculated live intraday chop / no-trade zone (24,125–24,165) between the ORB low breakdown threshold and the descending supply shelf.
  - Mapped high momentum downside breakdown flush zone (<24,115 targeting 24,075 / 24,050) and upside short-covering squeeze zone (>24,175 targeting 24,198 / 24,225).
  - Appended 5-minute tactical execution action plan and updated AI levels to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.29 — 25 Aug 2026 — Intraday Tactical Update (01:30 PM Pre-Closing Breakout Mapping)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 01:30 PM (Spot: 24,126.90, Day High: 24,198.25, Day Low: 24,115.45, 15M ORB: 24,128.85–24,198.25, Proxied Future Volume: 0.90x 8-bar average).
  - Re-calculated live intraday compression / no-trade chop zone (24,118–24,148) around the ORB low consolidation shelf.
  - Mapped high momentum downside long-unwinding flush zone (<24,115 targeting 24,075 / 24,050 / 24,020) and upside short-covering squeeze zone (>24,155 targeting 24,198 / 24,225 / 24,250).
  - Appended 5-minute tactical execution action plan and updated AI levels to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.30 — 25 Aug 2026 — Market Summary Collapsible Entries

- **Market Summary Section (`js/ui/levels.js`, `css/levels.css`)**:
  - Implemented collapsible accordion cards for individual market summary entries in the Daily Levels tab.
  - Automatically keeps only the latest market summary update expanded by default while collapsing older historical entries to save vertical space.
  - Added click-to-toggle interactivity for each entry with smooth chevron indicators, source badges, first-line preview titles, and a distinct "LATEST" status pill.
- **Files Modified**: `README.md`, `js/ui/levels.js`, `css/levels.css`

### v2.3.31 — 25 Aug 2026 — Focused Visual Chart Map with Collapsible Price Levels

- **Visual Chart Map Focused View (`js/ui/levels.js`, `css/levels.css`, `index.html`)**:
  - Implemented dynamic focused view showing 6–7 levels in total centered on the live market price (3 levels above and 3 levels below the current price).
  - Configured the closest/current level card to remain expanded by default while collapsing outer levels into space-saving preview bars.
  - Added click-to-expand interactivity on all chart cards so any level can be viewed in detail on demand.
  - Added a `🎯 Focused (±3) / 🌐 All Levels` mode toggle pill to switch between focused and full chart views.
- **Files Modified**: `README.md`, `js/ui/levels.js`, `css/levels.css`, `index.html`

### v2.3.32 — 25 Aug 2026 — Cleaned Visual Chart Map Header Tags

- **Visual Chart Map Refinement (`js/ui/levels.js`)**:
  - Removed redundant `CURRENT` status pill badge from the active chart level header for a cleaner, streamlined layout.
- **Files Modified**: `README.md`, `js/ui/levels.js`

### v2.3.33 — 25 Aug 2026 — Expanded Cards in Full Maps View

- **Visual Chart Map Full View Mode (`js/ui/levels.js`)**:
  - Configured Full Map View (`🌐 All Levels`) to render all price level cards uncollapsed/expanded by default with complete behavioral notes and TP/SL details.
  - Focused View (`🎯 Focused (±3)`) continues to keep only the active level open and outer levels collapsed.
- **Files Modified**: `README.md`, `js/ui/levels.js`

### v2.3.34 — 26 Aug 2026 — Pre-Market Briefing & Tactical AI Plan

- **Pre-Market Briefing & Level Mapping (`daily_plan.js`)**:
  - Generated pre-market structural analysis for August 26, 2026 covering overnight global cues, crude oil price drops, and GIFT Nifty gap-up indication (+75 to +90 pts).
  - Appended August 26 Pre-Market Tactical Summary to `window.dailyPlanSummary` with market structure, key resistance/support zones, SMC POIs, 5-minute action triggers, and risk guidelines.
  - Appended structured AI levels to `window.dailyPlanData` encompassing macro extension targets (24,500–24,560), 1H supply blocks (24,380–24,450), 15m bullish FVG retest base (24,270–24,300), and breakdown pivot (24,260).
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.35 — 26 Aug 2026 — Intraday Tactical Update (01:30 PM / 14:05 IST)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 01:30 PM / 14:05 IST (Spot: 24,266.95, Day High: 24,360, Day Low: 24,200, 15M ORB: 24,309.50–24,363.20, Proxied Future Volume: 1.0x 8-bar avg).
  - Re-calculated live intraday compression / no-trade chop zone (24,245–24,290) between micro-support (24,245) and overhead 24,290–24,300 CE resistance / 15M ORB Low shelf.
  - Mapped high momentum upside short-covering squeeze zone (>24,295–24,310 targeting 24,340 / 24,360) and downside long-unwinding breakdown zone (<24,240 and <24,195 targeting 24,150 / 24,115).
  - Appended 5-minute tactical action triggers and updated `AI [14-05]` levels to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.36 — 27 Aug 2026 — Pre-Market Briefing & Tactical AI Plan

- **Pre-Market Briefing & Level Mapping (`daily_plan.js`)**:
  - Generated full pre-market structural briefing for August 27, 2026 covering global sentiment, overnight crude price drops ($87.24 Brent), Gold consolidation above $4,600, and GIFT Nifty gap-down indication (~80–90 pts to 24,120–24,135).
  - Appended August 27 Pre-Market AI Summary to `window.dailyPlanSummary` detailing market structure, key resistance/support zones, SMC POIs, 5-minute action triggers, 15m ORB rules, explosive momentum zones, and weekly expiry risk dynamics.
  - Appended 10 structured AI levels to `window.dailyPlanData` covering macro extension targets (24,500–24,560 / 23,800–23,850), overhead supply blocks (24,360–24,400), short-covering trigger (24,260), opening no-trade compression box (24,150–24,195), discount demand base (24,115–24,140), breakdown trigger (24,080), and macro demand floor (24,000–24,025).
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.37 — 27 Aug 2026 — Intraday Tactical Update (10:30 AM IST)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 10:30 AM IST (Spot: 24,180.75, Day High: 24,297.45, Day Low: 24,178.65, 15M ORB: 24,198.35–24,297.45, Proxied Future Volume: 1.0x 8-bar avg).
  - Re-calculated live intraday compression / no-trade chop zone (24,180–24,200) around the 15M ORB Low shelf and current Day Low.
  - Mapped high momentum downside breakdown cascade zone (<24,175 Spot targeting 24,140 / 24,115 / 24,080) and upside short-covering squeeze triggers (>24,200 and >24,260 Spot targeting 24,297 Day High).
  - Appended 5-minute tactical action triggers and updated `AI` levels prepended with `[10:30]` to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.38 — 27 Aug 2026 — Intraday Tactical Update (12:00 PM IST)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 12:00 PM IST (Spot: 24,159.6, Day High: 24,297.45, Day Low: 24,137.15, 15M ORB: 24,198.35–24,297.45, Day Open: 24,277.6, Proxied Future Volume: 1.0x 8-bar avg).
  - Re-calculated live intraday compression / no-trade chop zone (24,150–24,175) between current consolidation and broken support / ORB Low shelf.
  - Mapped high momentum downside breakdown cascade zone (<24,135 Spot targeting 24,100 / 24,080 / 24,025) and upside short-covering squeeze triggers (>24,180 and >24,200 Spot targeting 24,240 / 24,260 / 24,297 Day High).
  - Appended 5-minute tactical action triggers and updated `AI` levels prepended with `[12:00]` to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.39 — 27 Aug 2026 — Intraday Tactical Update (01:00 PM IST)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 01:00 PM IST (Spot: 24,180.8, Day High: 24,297.45, Day Low: 24,133.75, 15M ORB: 24,198.35–24,297.45, Day Open: 24,277.6, Proxied Future Volume: 1.0x 8-bar avg).
  - Re-calculated live intraday compression / no-trade chop zone (24,165–24,195) beneath the 15M ORB Low shelf and above intraday recovery support.
  - Mapped high momentum upside short-covering squeeze triggers (>24,200 and >24,260 Spot targeting 24,297.45 Day High / 24,340) and downside long-liquidation cascade zone (<24,130 Spot targeting 24,100 / 24,080 / 24,025).
  - Appended 5-minute tactical action triggers and updated `AI` levels prepended with `[13:00]` to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.40 — 27 Aug 2026 — Intraday Tactical Update (02:00 PM IST)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 02:00 PM IST (Spot: 24,131.5, Day High: 24,297.45, Day Low: 24,129.0, 15M ORB: 24,198.35–24,297.45, Day Open: 24,277.6, Proxied Future Volume: 1.0x 8-bar avg).
  - Re-calculated live intraday compression / no-trade chop zone (24,130–24,160) hovering along the fresh Day Low edge and final session expiry theta erosion band.
  - Mapped high momentum downside long-liquidation cascade zone (<24,125 Spot decisively taking out Day Low 24,129 targeting 24,080 / 24,025 / 24,000) and upside short-covering squeeze triggers (>24,175 and >24,200 Spot targeting 24,240 / 24,260 / 24,297.45 Day High).
  - Appended 5-minute tactical action triggers and updated `AI` levels prepended with `[14:00]` to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.41 — 27 Aug 2026 — Intraday Tactical Update (03:15 PM IST)

- **Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 03:15 PM IST (Spot: 24,133.05, Day High: 24,297.45, Day Low: 24,120.60, 15M ORB: 24,198.35–24,297.45, Day Open: 24,277.6, Proxied Future Volume: 1.0x 8-bar avg).
  - Re-calculated live intraday compression / no-trade chop zone (24,125–24,150) along the terminal closing expiry compression band.
  - Mapped high momentum downside liquidation cascade zone (<24,115 Spot breaking below Day Low 24,120.60 targeting 24,080 / 24,050) and upside short-covering squeeze triggers (>24,155 and >24,200 Spot targeting 24,180 / 24,200 / 24,240).
  - Appended 5-minute tactical action triggers and updated `AI` levels prepended with `[15:15]` to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.42 — 27 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (06:54 PM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Generated SMC & Global Forex market update for Gold Spot (XAU/USD) during London/New York session overlap (Spot: 2510.5, Day High: 2515.0, Day Low: 2495.0).
  - Mapped live intraday compression / no-trade chop zone ($2508.0–$2512.0) and high-momentum BSL breakout (> $2516.0) / SSL liquidation cascade (< $2505.0) zones.
  - Added dedicated Gold data structures `window.goldDailyPlanSummary` and `window.goldDailyPlanData` with AI-sourced levels prepended with `[18:54]`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`

### v2.3.43 — 27 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (07:40 PM IST Spot Recalibration)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Recalibrated live spot market structure and liquidity pools for Gold Spot (XAU/USD) at 07:40 PM IST (Spot: 4576.44, Day High: 4593.00, Day Low: 4570.00).
  - Mapped live intraday compression / no-trade chop zone ($4574.00–$4579.00), high-momentum BSL breakout (> $4584.00 / > $4594.00), and downside SSL liquidation cascade (< $4568.00) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[19:40]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`

### v2.3.44 — 27 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (08:40 PM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 08:40 PM IST (Spot: $4592.54, Day High: $4597.54, Day Low: $4587.54, 50% Equilibrium: $4592.54).
  - Mapped live intraday equilibrium compression / no-trade chop zone ($4590.00–$4594.00), high-momentum BSL breakout (> $4598.50), and downside SSL liquidation cascade (< $4586.00) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[20:40]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`

### v2.3.45 — 27 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (08:56 PM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 08:56 PM IST (Spot: $4591.69, Day High: $4596.69, Day Low: $4586.69, 50% Equilibrium: $4591.69).
  - Mapped live intraday equilibrium compression / no-trade chop zone ($4589.50–$4593.50), high-momentum BSL breakout (> $4597.50), and downside SSL liquidation cascade (< $4585.00) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[20:56]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`

### v2.3.46 — 27 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (10:49 PM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 10:49 PM IST (Spot: $4609.49, Day High: $4614.49, Day Low: $4604.49, 50% Equilibrium: $4609.49).
  - Mapped live intraday equilibrium compression / no-trade chop zone ($4607.50–$4611.50), high-momentum BSL breakout (> $4615.50), and downside SSL liquidation cascade (< $4603.50) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[22:49]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`

### v2.3.47 — 28 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (06:07 AM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 06:07 AM IST (Spot: $4590.06, Day High: $4595.06, Day Low: $4585.06, 50% Equilibrium: $4590.06).
  - Mapped live intraday equilibrium compression / no-trade chop zone ($4588.00–$4592.00), high-momentum BSL breakout (> $4596.00), and downside SSL liquidation cascade (< $4584.00) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[06:07]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`

### v2.3.48 — 28 Aug 2026 — NIFTY 50 Pre-Market Briefing & Strategy (09:00 AM IST)

- **NIFTY 50 Pre-Market Briefing (`daily_plan.js`)**:
  - Synthesized comprehensive pre-market briefing covering Global Macro Sentiment, Overnight Moves, News Triggers, and SMC Structure.
  - Mapped Nifty Spot Support & Resistance Table, Higher Timeframe (1H/Daily) Extreme Extension Targets (ATH 24,650 vs Macro Base 24,100–24,150), and 50% equilibrium chop zone (24,380–24,420).
  - Integrated High-Momentum Explosive Breakout Triggers (>24,480 Short-Covering Squeeze; <24,300 Liquidation Cascade) and 15-Minute Opening Range Filter Rule.
  - Appended AI-sourced Nifty levels (`[09:00]`) to `window.dailyPlanData` and comprehensive pre-market summary to `window.dailyPlanSummary`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Nifty_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`, `Nifty_Learn.md`

### v2.3.49 — 28 Aug 2026 — NIFTY 50 Intraday Tactical Update (10:30 AM IST)

- **NIFTY 50 Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 10:30 AM IST (Spot: 24,170.15, Day High: 24,188.30, Day Low: 24,106.55, 15M ORB: 24,106.55–24,158.25, Futures Volume: 1x).
  - Recalibrated live post-ORB equilibrium / no-trade chop zone (24,155.00–24,185.00), high-momentum upside short-covering trigger (>24,190.00), and downside bull-trap liquidation cascade (<24,150.00).
  - Appended exact 5-min BUY/SELL confirmation triggers and new AI-sourced Nifty levels prepended with `[10:30]` to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Nifty_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`, `Nifty_Learn.md`

### v2.3.50 — 28 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (08:03 PM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 08:03 PM IST (Spot: $4561.91, Day High: $4566.91, Day Low: $4556.91, 50% Equilibrium: $4561.91).
  - Mapped live intraday equilibrium compression / no-trade chop zone ($4560.00–$4564.00), high-momentum BSL breakout (> $4567.50), and downside SSL liquidation cascade (< $4555.50) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[20:03]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`

### v2.3.51 — 28 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (09:40 PM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 09:40 PM IST (Spot: $4507.23, Day High: $4688.00, Prior Day Low: $4570.80, Psychological Support: $4500.00).
  - Mapped live intraday discount compression / no-trade chop zone ($4504.00–$4510.00), high-momentum short-covering reclaim trigger (> $4515.00), and downside long-liquidation cascade (< $4497.00) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[21:40]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`, `Gold_Learn.md`

### v2.3.52 — 28 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (10:09 PM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 10:09 PM IST (Spot: $4485.77, Day High: $4688.00, Prior Broken Floor: $4515.30, 4H Demand Base: $4470.00–$4485.00).
  - Integrated London Close Exhaustion mechanics (10:00 PM - 10:30 PM IST position squaring) and DXY/US10Y intermarket correlations.
  - Mapped live intraday discount compression / no-trade chop zone ($4482.00–$4489.00), high-momentum short-covering squeeze trigger (> $4493.00), and downside long-liquidation cascade (< $4475.00) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[22:09]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`, `Gold_Learn.md`

### v2.3.53 — 29 Aug 2026 — NIFTY & GOLD Pre-Market Briefing (09:00 AM IST)

- **NIFTY & GOLD Pre-Market Briefing (`daily_plan.js`)**:
  - Conducted full 8-point pre-market synthesis covering global sentiment, overnight moves (US Fed Kevin Warsh hawkish rate hike expectations, 10Y yield spike to 4.72%, DXY strength, Gold test of 4H demand), and key macro events.
  - Formatted Nifty Support & Resistance levels into structured Markdown table with emoji highlighting (🟢 BUY, 🔴 SELL, ⚪ NEUTRAL).
  - Defined Higher Timeframe (1H/Daily) Extreme Extension Targets (ATH expansion 24,650–24,750 vs macro capitulation base 23,900–23,950).
  - Outlined exact 5-min intraday action plans, High Momentum / Explosive Zones (> 24,220 Spot / < 24,095 Spot), 15-Minute Opening Range filter rules, and extreme gap contingency plans.
  - Appended AI-sourced Nifty levels (`[09:00]`) and comprehensive briefing summary to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed level-by-level educational breakdown ("What the retail trader sees" vs "What the smart money sees") to `Nifty_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`, `Nifty_Learn.md`

### v2.3.54 — 30 Aug 2026 — NIFTY & GOLD Pre-Market Briefing (09:00 AM IST)

- **NIFTY & GOLD Pre-Market Briefing (`daily_plan.js`)**:
  - Executed full 8-point pre-market workflow synthesizing global sentiment (Dow >52,000, Nasdaq rally, Nikkei gains), overnight commodity/forex moves (Gold consolidation at $4,529.90 near 4H demand floor, DXY at 99.68, US 10Y Yield at 4.72%), and macro calendar.
  - Calculated Nifty 50 Calibrated 5-Pillar Daily Bias (Score: +0.5 / +6.0, ⚪ NEUTRAL / Chop Regime, Invalidation: 24,207.75) and injected Tactical Directives.
  - Mapped Nifty Support & Resistance levels into structured Markdown table with emoji highlighting (🟢 BUY, 🔴 SELL, ⚪ NEUTRAL).
  - Formatted Higher Timeframe (1H/Daily) Extreme Extension Targets (ATH expansion 24,650–24,750 vs macro capitulation base 23,850–23,900).
  - Outlined exact 5-min intraday action plans, High Momentum / Explosive Zones (> 24,220 Spot / < 24,090 Spot), 15-Minute Opening Range filter rules, and extreme gap contingency plans.
  - Appended AI-sourced Nifty levels (`[09:00]`) and comprehensive briefing summary to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed level-by-level educational breakdown ("What the retail trader sees" vs "What the smart money sees") to `Nifty_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`, `Nifty_Learn.md`

### v2.3.55 — 31 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (02:36 AM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 02:36 AM IST (Spot: $4454.51, Day High: $4688.00, Prior Broken Floor: $4495.00, 4H Demand Base: $4445.00–$4455.00).
  - Factored in trigger: Level Exhaustion Wick Breakout (Candle High $4688.00 > Max AI Level $4635.00) followed by long-liquidation cascade and discount equilibrium compression.
  - Mapped live intraday compression / no-trade chop zone ($4451.00–$4458.00), high-momentum short-covering squeeze trigger (> $4462.00), and downside long-liquidation cascade (< $4445.00) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[02:36]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`, `Gold_Learn.md`

### v2.3.57 — 31 Aug 2026 — NIFTY & GOLD Pre-Market Briefing (09:00 AM IST)

- **NIFTY & GOLD Pre-Market Briefing (`daily_plan.js`)**:
  - Executed full 8-point pre-market workflow synthesizing global sentiment (US index consolidation, DXY at 99.59, 10Y Yield at 4.72%, Brent/WTI crude at $84.92, Asian indices mixed), overnight commodity/forex moves (Gold consolidation at $4,475.90 after $4,402 flush, GIFT Nifty flat-to-mild tick open ~24,117.55), and macro calendar.
  - Calculated Nifty 50 Calibrated 5-Pillar Daily Bias (Score: -2.5 / +6.0, ⚪ NEUTRAL / Chop Regime, Invalidation: 24,090.85) and injected Tactical Directives.
  - Formatted Nifty Support & Resistance levels into structured Markdown table with emoji highlighting (🟢 BUY, 🔴 SELL, ⚪ NEUTRAL).
  - Defined Higher Timeframe (1H/Daily) Extreme Extension Targets (ATH expansion 24,650–24,750 vs macro capitulation base 23,850–23,900).
  - Outlined exact 5-min intraday action plans, High Momentum / Explosive Zones (> 24,220 Spot / < 24,090 Spot), 15-Minute Opening Range filter rules, and extreme gap contingency plans.
  - Appended AI-sourced Nifty levels (`[09:00]`) and comprehensive briefing summary to `window.dailyPlanSummary` and `window.dailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed level-by-level educational breakdown ("What the retail trader sees" vs "What the smart money sees") to `Nifty_Learn.md` and `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`, `Nifty_Learn.md`, `Gold_Learn.md`

### v2.3.58 — 31 Aug 2026 — Gold (XAU/USD) Intraday Tactical Update (01:36 PM IST)

- **Gold (XAU/USD) Intraday Tactical Update (`daily_plan.js`)**:
  - Processed live spot market action at 01:36 PM IST (Spot: $4447.59, Day High: $4521.50, Day Low: $4445.60).
  - Integrated London Open & Asian Range Sweep mechanics (Judas Swing probes, DXY ~99.58–99.68, US 10Y Yields at 4.72%).
  - Mapped live intraday discount compression / no-trade chop zone ($4444.00–$4452.00), high-momentum short-covering squeeze trigger (> $4456.00), and downside long-liquidation cascade (< $4442.00) zones.
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[13:36]` to `window.goldDailyPlanSummary` and `window.goldDailyPlanData`.
- **Mentorship Log Update**:
  - Appended detailed educational breakdown ("What retail sees" vs "What smart money sees") to `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `sw.js`, `Gold_Learn.md`

### v2.3.59 — 01 Sep 2026 — Levels Tab Fixes & Asset Data Isolation Contract

- **Data Partitioning & Scope Attachment (`daily_plan.js`)**:
  - Restructured `daily_plan.js` into 4 dedicated, explicit `window.` scope arrays (`window.dailyPlanSummary`, `window.goldDailyPlanSummary`, `window.btcDailyPlanSummary`, `window.sp500DailyPlanSummary`).
  - Fixed scope issue where `btcDailyPlanData` and `btcDailyPlanSummary` were declared without `window.` prefix.
  - Eliminated cross-asset briefing contamination on NIFTY and restored GOLD, BTC, and S&P 500 market summaries.
- **Level Deduplication & Title Extractor (`levels.js`)**:
  - Upgraded `formatCompactPaneHeader()` to search full multi-line text bodies for spot prices, timestamps `(HH:MM AM/PM IST)`, and session triggers, bypassing ASCII divider banners (`====`).
  - Updated `initLevels()` deduplication logic to normalize timestamp tags (`[HH:MM]`) in behavior strings, preventing duplicate level cards from stacking on visual chart maps.
- **Scroll Container & Agent Rules (`levels.css`, `.agents/rules/daily-plan-updates.md`)**:
  - Added vertical scrolling (`overflow-y: auto`) to `.right-col` and capped `#levels-summary-body` max height to keep both Market Summary and Visual Chart Map visible and accessible.
  - Recorded mandatory Asset Isolation & Data Structure Contract in `.agents/rules/daily-plan-updates.md` to prevent future AI appender regressions.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `js/ui/levels.js`, `css/levels.css`, `.agents/rules/daily-plan-updates.md`, `sw.js`

### v2.3.60 — 01 Sep 2026 — Clear All Summary Clearing, Nifty Data Restoration & Scroll Un-trapping

- **Clear All Summary Clearing (`levels.js`)**:
  - Updated "Clear All" (`btn-level-clear`) button handler to clear both mapped level cards AND hide/clear the Market Summary panel (`#levels-summary-panel`) for the active asset tab.
  - Added asset-level `clearedSummaries` state tracking so "Clear All" hides the summary, and "Sync Plan" (`btn-level-sync`) restores fresh levels and Market Summary entries.
- **Nifty Data Restoration (`daily_plan.js`)**:
  - Restored `window.dailyPlanData` array in `daily_plan.js` containing active Nifty trade plan levels, allowing automatic server syncing and eliminating stale 127-level cache stacking from `localStorage`.
- **Right Column Un-trapped Layout (`levels.css`)**:
  - Removed `position: sticky` and fixed `height: calc(100vh - 8rem)` from `.right-col`.
  - Capped `#levels-summary-body` max-height to `420px; overflow-y: auto;`, enabling natural page-level scrolling down to the Visual Chart Map when Market Summary is expanded.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `js/ui/levels.js`, `css/levels.css`, `sw.js`

### v2.3.61 — 01 Sep 2026 — Persistent Clear All State Across Page Refreshes

- **Persistent Clear State (`levels.js`)**:
  - Implemented persistent `storageKey + '_cleared'` state tracking in `localStorage` when **Clear All** (`btn-level-clear`) is clicked.
  - Updated `initLevels()` so page reloads (F5) respect the explicit clear state, keeping mapped levels empty and Market Summary hidden across refreshes until **Sync Plan** (`btn-level-sync`) is explicitly tapped.
- **Files Modified**: `README.md`, `js/ui/levels.js`, `sw.js`

### v2.3.62 — 01 Sep 2026 — Asset Tab Switching Clear-State Persistence Fix

- **Asset Tab Switching Fix (`levels.js`)**:
  - Updated asset tab button click handlers (NIFTY, GOLD, BTC, S&P 500) to call `initLevels(false)` instead of `initLevels(true)`.
  - Prevents asset tab switching from triggering force resets that erased `_cleared` flags in `localStorage`.
  - Ensures **Clear All** state persists seamlessly across tab switches, view navigations, and F5 page reloads until **🔄 Sync Plan** is explicitly tapped.
- **Files Modified**: `README.md`, `js/ui/levels.js`, `sw.js`

### v2.3.63 — 01 Sep 2026 — F5 Page Reload & Background Sync Clear-State Retention Fix

- **Manual vs Background Sync Separation (`levels.js`)**:
  - Differentiated manual **🔄 Sync Plan** button clicks (`isManualSync = true`) from automatic background/page-load plan checks (`autoSyncDailyPlan`).
  - Enforced that `localStorage.removeItem(storageKey + '_cleared')` is ONLY executed on explicit manual **Sync Plan** clicks.
  - Guarantees **Clear All** state remains 100% persistent across F5 page reloads, tab switches, and app refreshes until **🔄 Sync Plan** is manually tapped.
- **Files Modified**: `README.md`, `js/ui/levels.js`, `sw.js`

### v2.3.64 — 01 Sep 2026 — Market Summary Chronological Ordering Fix

- **Briefing Ordering Fix (`levels.js`)**:
  - Removed `.reverse()` call from `renderSummary()` iteration over `summaryData`.
  - Since summary arrays in `daily_plan.js` are prepended with the newest briefing at index `0`, removing `.reverse()` guarantees the newest update (e.g. `04:18 AM Asian Session`) appears at the top marked `LATEST`.
  - Older briefings follow sequentially underneath in clean descending chronological order.
- **Files Modified**: `README.md`, `js/ui/levels.js`, `sw.js`

### v2.3.65 — 01 Sep 2026 — Smart New-Plan Signature Detection for Ad-Hoc AI Runs

- **Smart New-Plan Signature Tracking (`levels.js`)**:
  - Implemented `storageKey + '_cleared_sig'` snapshotting when **Clear All** (`btn-level-clear`) is clicked.
  - Updated `initLevels()` to compare incoming plan signatures (`planSig`) against `clearedSig`.
  - Same plan continues to stay 100% hidden across F5 page reloads, tab switches, and app restarts.
  - When a brand-NEW Ad-Hoc AI run / briefing is published to `daily_plan.js` on the server (`planSig !== clearedSig`), the app automatically detects the new run, un-clears, and displays the fresh Ad-Hoc analysis and levels instantly on screen without requiring Ctrl+F5 or manual Sync Plan.
- **Files Modified**: `README.md`, `js/ui/levels.js`, `sw.js`

### v2.3.66 — 01 Sep 2026 — Gold (XAU/USD) Intraday Tactical Update (04:43 AM IST)

- **Gold Intraday Tactical Update (`daily_plan.js`, `Gold_Learn.md`)**:
  - Published comprehensive XAU/USD Intraday Tactical Briefing (Spot: $4444.15 | Trigger: Manual Ad-Hoc Run).
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[04:43]` to `window.goldDailyPlanData` and `window.goldDailyPlanSummary`.
  - Updated SMC Masterclass educational walkthrough in `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.67 — 01 Sep 2026 — BTC Data Restoration & Tab Glow Badge Removal Fix

- **BTC Data Array Restoration (`daily_plan.js`)**:
  - Restored `window.btcDailyPlanSummary` and `window.btcDailyPlanData` arrays in `daily_plan.js` (which had been truncated during a previous ad-hoc script run).
  - Restored active BTC Market Summaries and key levels with explicit `window.` scope prefixes.
- **Tab Glow Badge Removal (`levels.js`)**:
  - Updated `updateAssetTabBadges()` signature caching to permanently clear tab glow indicators (`.btn-tab-updated`) when an active tab is checked and navigated away from.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `js/ui/levels.js`, `sw.js`

### v2.3.68 — 01 Sep 2026 — Standardized Daily Bias & Market Structure Integration

- **Daily Market Bias Preamble & Section 1 Renderer (`levels.js`)**:
  - Updated `renderSummaryTableContent()` to render any top Daily Market Bias & Outlook preamble text in a highlighted hero banner above Section 1.
  - Ensures Daily Market Bias (`🟢 BULLISH`, `🔴 BEARISH`, `⚪ NEUTRAL`), score, invalidation floor, and Section 1 Market Structure display consistently across all 4 asset tabs (NIFTY, GOLD, BTC, S&P 500) for both pre-market and ad-hoc runs.
- **Files Modified**: `README.md`, `js/ui/levels.js`, `sw.js`

### v2.3.69 — 01 Sep 2026 — NIFTY 50 & GOLD Pre-Market Briefing (09:10 AM IST)

- **Pre-Market Tactical Briefing (`daily_plan.js`, `Nifty_Learn.md`, `Gold_Learn.md`)**:
  - Published comprehensive 09:10 AM IST Pre-Market Tactical Briefing for NIFTY 50 (Spot: 24,077.55 | Daily Bias: ⚪ NEUTRAL -1.5 / +6.0) and Gold (Spot: $4,484.80).
  - Appended exact 5-min/15-min tactical triggers, High Momentum zones, and refreshed `[09:10]` AI levels to `window.dailyPlanData` and `window.dailyPlanSummary`.
  - Appended Smart Money Concepts (SMC) educational logs to `Nifty_Learn.md` and `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`

### v2.3.71 — 01 Sep 2026 — Multi-Asset Dedicated Physical JS Files Architecture

- **Dedicated Physical Data Files (`js/data/`)**:
  - Created 4 dedicated physical JS files: `nifty_daily_plan.js`, `gold_daily_plan.js`, `btc_daily_plan.js`, and `sp500_daily_plan.js`.
  - Guarantees 100% physical file isolation — no background script can ever overwrite another asset's data file.
  - Included all 4 script tags in `index.html` and `sw.js` precache list.
- **Automation Pipeline Alignment (`C:\Nitish\ClaudeApps\Utilities`)**:
  - Updated `sync_briefing_to_daily_plan.py`, `inject_nifty_bias.py`, `inject_gold_bias.py`, `inject_sp500_bias.py`, `sp500_copilot_main.py`, and `config.py` (Bitcoin Setup) to target their respective dedicated JS files.
- **Files Modified**: `README.md`, `index.html`, `sw.js`, `js/data/nifty_daily_plan.js`, `js/data/gold_daily_plan.js`, `js/data/btc_daily_plan.js`, `js/data/sp500_daily_plan.js`

### v2.3.72 — 01 Sep 2026 — Gold (XAU/USD) Intraday Tactical Update (06:40 PM IST)

- **Gold Intraday Tactical Update (`gold_daily_plan.js`, `daily_plan.js`, `Gold_Learn.md`)**:
  - Published comprehensive XAU/USD Intraday Tactical Briefing (Spot: $4332.15 | Trigger: Extreme Price Shift ($25.45 >= $15.00)).
  - Appended exact 5-min/15-min confirmation triggers and new AI-sourced Gold levels prepended with `[18:40]` to `window.goldDailyPlanData` and `window.goldDailyPlanSummary`.
  - Updated SMC Masterclass educational walkthrough in `Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/gold_daily_plan.js`, `js/data/daily_plan.js`

### v2.3.73 — 02 Sep 2026 — Gold (XAU/USD) Intraday Tactical Update (06:30 AM IST)

- **Gold Intraday Tactical Update (`daily_plan.js`, `gold_daily_plan.js`, `Gold_Learn.md`)**:
  - Published comprehensive XAU/USD Intraday Tactical Briefing (Spot: $4315.78 | Trigger: Level Exhaustion Breakdown (Spot $4315.78 < Min AI Level $4322.00)).
  - Appended exact 5-min/15-min confirmation triggers, High Momentum zones, and new AI-sourced Gold levels prepended with `[06:30]` to `window.goldDailyPlanData` and `window.goldDailyPlanSummary`.
  - Updated SMC Masterclass educational walkthrough in `Gold Setup v2/Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `js/data/gold_daily_plan.js`

### v2.3.74 — 02 Sep 2026 — Gold (XAU/USD) Intraday Tactical Update (08:15 AM IST)

- **Gold Intraday Tactical Update (`daily_plan.js`, `gold_daily_plan.js`, `Gold_Learn.md`)**:
  - Published comprehensive XAU/USD Intraday Tactical Briefing (Spot: $4309.39 | Trigger: Extreme Price Shift ($18.47 >= $15.00)).
  - Appended exact 5-min/15-min confirmation triggers, High Momentum zones, and new AI-sourced Gold levels prepended with `[08:15]` to `window.goldDailyPlanData` and `window.goldDailyPlanSummary`.
  - Updated SMC Masterclass educational walkthrough in `Gold Setup v2/Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `js/data/gold_daily_plan.js`

### v2.3.75 — 02 Sep 2026 — NIFTY 50 & GOLD Pre-Market Tactical Briefing (09:10 AM IST)

- **Pre-Market Tactical Briefing (`daily_plan.js`, `nifty_daily_plan.js`, `Nifty_Learn.md`)**:
  - Published comprehensive 09:10 AM IST Pre-Market Tactical Briefing for NIFTY 50 (Spot: 24,055.80 | Daily Bias: ⚪ NEUTRAL -1.5 / +6.0) and Gold (Spot: $4,293.48).
  - Appended exact 5-min/15-min tactical triggers, High Momentum / Explosive Zones, and refreshed `[09:10]` AI levels to `window.dailyPlanData` and `window.dailyPlanSummary`.
  - Maintained dedicated physical isolation across `daily_plan.js` and `nifty_daily_plan.js`.
  - Appended Smart Money Concepts (SMC) educational logs to `Nifty_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `js/data/nifty_daily_plan.js`

### v2.3.76 — 02 Sep 2026 — Gold (XAU/USD) Intraday Tactical Update (06:00 PM IST)

- **Gold Intraday Tactical Update (`daily_plan.js`, `gold_daily_plan.js`, `Gold_Learn.md`)**:
  - Published comprehensive XAU/USD Intraday Tactical Briefing (Spot: $4336.78 | Trigger: Scheduled 06:00 PM Update (New York Pre-Market & US Data)).
  - Appended exact 5-min/15-min confirmation triggers, High Momentum zones, and new AI-sourced Gold levels prepended with `[18:00]` to `window.goldDailyPlanData` and `window.goldDailyPlanSummary`.
  - Updated SMC Masterclass educational walkthrough in `Gold Setup v2/Gold_Learn.md`.
- **Files Modified**: `README.md`, `js/data/daily_plan.js`, `js/data/gold_daily_plan.js`

### v2.3.77 — 24 Sep 2026 — Multi-Asset Interactive Level Charts: Zoom Retention, Live OHLC Telemetry & Interactive Scrollbar

- **Interactive Chart PWAs Upgrade (`nifty_interactive_chart.html`, `gold_interactive_chart.html`, `btc_interactive_chart.html`, `sp500_interactive_chart.html`)**:
  - **Intact Zoom & Pan Retention**: Chart state engine tracks `userLogicalRange` via `subscribeVisibleLogicalRangeChange` and preserves exact zoom level across 15-second auto-refreshes. Added a `🎯 Snap to Live` toolbar button to quickly jump back to developing candles.
  - **Live & Crosshair OHLC Telemetry Header**: Floating glassmorphism banner `.ohlc-legend-bar` displaying real-time `Open`, `High`, `Low`, `Close`, `Price Change`, and `Change %` on crosshair move, defaulting to the developing candle when off-canvas.
  - **Interactive Horizontal Scrollbar Track**: HTML5 horizontal range track `.chart-scrollbar-container` with custom gradient thumb for smooth mouse-drag scrolling through historical candle data.
- **Files Modified**: `nifty_interactive_chart.html`, `gold_interactive_chart.html`, `btc_interactive_chart.html`, `sp500_interactive_chart.html`, `README.md`







- fix(sp500): move 7 PM adhoc AI copilot briefing from daily_plan.js to dedicated sp500_daily_plan.js to fix missing update in UI



### v2.3.78 — 25 Sep 2026 — YouTube Video & Shorts Embed Support in Observations & Revision

- **Observations & Revision Feed (js/utils/image.js, styles.css, index.html, js/ui/revision.js, js/ui/revision1.js, sw.js)**:
  - **Universal YouTube Embed Parser**: Added parsing and extraction logic for all standard YouTube URL formats including standard watch links (youtube.com/watch?v=...), shortened links (youtu.be/...), YouTube Shorts (youtube.com/shorts/...), embeds, live streams, and timestamp parameters (t=1m30s, start=90).
  - **Embedded Responsive Player**: Renders an inline iframe player with standard 16:9 aspect ratio for regular videos and a dedicated 9:16 vertical ratio for YouTube Shorts.
  - **Touch & Swipe Protection**: Integrated stopPropagation and swipe touch bypasses (.youtube-preview-wrap) in revision swipe cards and feed tiles to prevent accidental card navigation or tile toggling during video playback.
  - **Service Worker Bypass**: Updated sw.js to ensure YouTube domains (youtube.com, youtu.be, ytimg.com, youtube-nocookie.com) bypass service worker interception.
- **Files Modified**: README.md, js/utils/image.js, styles.css, index.html, js/ui/revision.js, js/ui/revision1.js, sw.js

### v2.3.79 — 27 Sep 2026 — Vantage Forex & CFD Spread-Adjusted Position Calculator & Config Modal

- **Vantage Position Size Calculator (`vantage_position_calculator.html`, `index.html`, `btc_interactive_chart.html`, `gold_interactive_chart.html`, `sw.js`)**:
  - **Standalone Interactive Sizer**: Built dedicated spread-adjusted position sizing calculator for Vantage MT5 instruments with dynamic leverage selection (`1:05`, `1:1`, `1:50`, `1:100`, `1:500`, default `1:500`), minimum lot step floor rounding (`0.01` for BTC/Gold), and real-world execution mechanics (Option A).
  - **Option A Broker Level Formulas**: Automatic target and stop loss adjustments for broker execution friction (BUY fills at Ask `Entry + Spread`; SELL fills at Bid `Entry` with broker TP set to `Target + Spread` and SL set to `Stop + Spread`).
  - **Interactive Config Master Table Modal (`⚙️ Config Table`)**: In-app modal table allowing users to add, edit, or delete custom assets, brokers, lot steps, decimals, and default spreads, backed by browser `localStorage` persistence and factory reset.
  - **1-Click Copy Buttons**: One-click clipboard copy buttons for `Order Stop Loss`, `Order Take Profit`, and `Tradeable Lots`.
  - **Universal App Access**: Integrated `🧮 Sizer` launcher buttons in the main navigation bar, Live Chart panel, and interactive chart toolbars.
- **Files Modified / Added**: `vantage_position_calculator.html`, `index.html`, `btc_interactive_chart.html`, `gold_interactive_chart.html`, `sw.js`, `version`, `README.md`

### v2.3.80 — 27 Sep 2026 — Asset-Isolated EOD Forecast Scorecard & 4 Canonical AI Tags

- **Levels View EOD Scorecard Isolation (`js/ui/levels.js`, `index.html`, `sw.js`)**:
  - **Dedicated Per-Asset Sandboxing**: Completely isolated scorecard statistics and review logs into per-asset `localStorage` stores (`levelsScorecardHistory_BTC`, `levelsScorecardHistory_GOLD`, `levelsScorecardHistory_SP500`, `levelsScorecardHistory_NIFTY`), preventing YouTube channel data from cross-contaminating non-Nifty assets.
  - **4 Canonical AI Setup Categories**: Automated level parsing to map setups into 4 clean categories:
    - `AI B` (Section 5 Tactical Buys: `[B1]`, `[B2]`, etc.)
    - `AI S` (Section 5 Tactical Sells: `[S1]`, `[S2]`, etc.)
    - `AI KB` (Key Support Buys: `[KB1]`, `[KB2]`, etc.)
    - `AI KS` (Key Resistance Sells: `[KS1]`, `[KS2]`, etc.)
  - **Live Outcome Linking**: Marking levels as `Worked` or `Failed` directly updates the corresponding setup row and header ratio pill in real time.
  - **Asset-Scoped Reset**: "Reset Stats" wipes only the active asset's ledger, leaving other assets intact.
- **Files Modified**: `js/ui/levels.js`, `index.html`, `sw.js`, `version`, `README.md`

### v2.3.81 — 27 Sep 2026 — Levels Tab Visual Hierarchy Realignment (Sequence A)

- **Levels View UX Ergonomics (`index.html`, `sw.js`)**:
  - **Toolbar Relocation**: Moved `[1] Intraday 5m Reaction Analysis` toolbar from the top of the page down to the very bottom, giving immediate visual prominence to charts and plan summaries upon opening the tab.
  - **Left Column Reordering (Sequence A)**: Realigned panels in `.left-col` across all 4 assets:
    1. `[2] Live Chart` (top)
    2. `[5] 📊 EOD Forecast Scorecard` (promoted directly below the chart for instant win rate visibility)
    3. `[4] 📋 Mapped Levels` (actionable levels cards)
    4. `[3] ✍️ Plan a Trade` (collapsible manual entry form placed at bottom)
- **Files Modified**: `index.html`, `sw.js`, `version`, `README.md`

### v2.3.82 — 27 Sep 2026 — Interactive Charts: Scrollable Toolbar with Edge-Dimming Nav Buttons & Ergonomic Reordering

- **Universal Scrollable Toolbar (`btc_interactive_chart.html`, `gold_interactive_chart.html`, `nifty_interactive_chart.html`, `sp500_interactive_chart.html`)**:
  - **Trade Journal Navigation Parity**: Implemented a responsive `.controls-wrapper` featuring left (`<`) and right (`>`) arrow buttons styled identically to the main Trade Journal tab bar (`.tabs-nav-btn`) with smooth `±180px` stepping, horizontal trackpad/mouse-wheel scroll translation, and `.at-edge` opacity dimming.
  - **Dynamic Visibility Observer**: Integrated a lightweight `MutationObserver` on the button row to dynamically recalculate scroll boundaries whenever the `🎯 Snap to Live` button toggles between hidden and visible during user chart interactions.
  - **Ergonomic Button Reordering**: Realigned the button bar across all 4 charts to place high-priority chart actions upfront and low-priority countdown telemetry at the end:
    1. `🔍 Zoom Candles`
    2. `🎯 Snap to Live`
    3. `🧮 Sizer` *(added to Nifty & S&P 500 for universal layout consistency)*
    4. `➕ Add Line`
    5. `📍 Lines ON/OFF`
    6. `🔔 Enable Notifications`
    7. `⚡ Refresh Data` / `Refresh Now`
    8. `🔄 Auto Refresh: XXs`
- **Files Modified**: `btc_interactive_chart.html`, `gold_interactive_chart.html`, `nifty_interactive_chart.html`, `sp500_interactive_chart.html`, `sw.js`, `README.md`

### v2.3.83 — 27 Sep 2026 — Interactive Charts: Strict Timeframe Candle Close Alert Engine & Minimalist Format

- **Strict Finalized Bar Close Crossing Engine**:
  - **Causal Bar Completion Evaluation**: Upgraded crossing detection from live forming ticks (`candles[candles.length - 1]`) to strictly completed, finalized candle closes (`candles[candles.length - 2]`).
  - **Wick False-Alarm Elimination**: The alert engine tracks `lastEvaluatedClosedCandleTime`, evaluating crossings strictly once per completed bar when a new candle timestamp opens. Intra-bar wicks and mid-candle fluctuations will no longer trigger false alarms.
  - **Timeframe Awareness & Resync**: Automatically tracks active timeframe (`5M` or `15M`) across BTC, Gold, Nifty 50, and S&P 500, with state-resetting on timeframe switches and first activation to prevent historical false alarms.
  - **Option 2 Minimalist Alert Design**: Streamlined alert messages across desktop notifications, audio chimes, and in-app toasts for instant 0.5s glanceability:
    - *Bullish*: `🚀 {Asset} {TF} • Above [{Tag}]` (`Level: ${Price} • Close: ${Close}`)
    - *Bearish*: `🔻 {Asset} {TF} • Below [{Tag}]` (`Level: ${Price} • Close: ${Close}`)
- **Files Modified**: `btc_interactive_chart.html`, `gold_interactive_chart.html`, `nifty_interactive_chart.html`, `sp500_interactive_chart.html`, `sw.js`, `README.md`

### v2.3.84 — 27 Sep 2026 — Main Navigation Bar: Tab Sequence Optimization & Clean Text Labels

- **Ergonomic Navbar Sequence (`index.html`, `sw.js`, `version`)**:
  - Reordered main navigation tabs to streamline active trading workflows:
    1. `Dashboard`
    2. `Revision`
    3. `Levels` *(Promoted adjacent to Revision)*
    4. `Trade Log` *(Promoted adjacent to Levels)*
    5. `Sizer`
    6. `Candle`
    7. `Stocks`
    8. `TV Alerts`
    9. `AI Coach`
    10. `AI Co-Pilot`
    11. `Accuracy`
  - **Emoji Icon Removal**: Cleaned up tab labels by removing leading emojis (`🤖 AI Co-Pilot` $\rightarrow$ `AI Co-Pilot`, `🎯 Accuracy` $\rightarrow$ `Accuracy`, `🧮 Sizer` $\rightarrow$ `Sizer`) for a sleek, distraction-free aesthetic.
- **Files Modified**: `index.html`, `sw.js`, `version`, `README.md`

### v2.3.85 — 28 Sep 2026 — Universal Interactive Chart & EOD Scorecard Cross-Tab Synchronization

- **Per-Asset Storage Key Alignment (`btc_interactive_chart.html`, `gold_interactive_chart.html`, `sp500_interactive_chart.html`, `nifty_interactive_chart.html`)**:
  - Replaced legacy global keys (`levelsScorecardHistory`, `levelsLoggedReviews`) with isolated per-asset keys matching `levels.js`:
    - BTC: `levelsScorecardHistory_BTC` & `levelsLoggedReviews_BTC`
    - Gold: `levelsScorecardHistory_GOLD` & `levelsLoggedReviews_GOLD`
    - S&P 500: `levelsScorecardHistory_SP500` & `levelsLoggedReviews_SP500`
    - Nifty: `levelsScorecardHistory_NIFTY` & `levelsLoggedReviews_NIFTY`
- **Canonical Setup Category Mapping (`AI B`, `AI S`, `AI KB`, `AI KS`)**:
  - Added `getCanonicalSetupCategory(tag, behavior, bias)` helper across BTC, Gold, and S&P 500 interactive charts.
  - Dynamically resolves raw tags like `[S1]`, `[B1]`, `[KB1]`, `[KS1]`, `[SP_B1]`, `[G_KS1]` into canonical categories before recording outcomes and displaying on level card headers.
- **Cross-Tab & Cross-Window Instant Scorecard Refresh (`js/ui/levels.js`)**:
  - Added native `storage` event listener on `window` in `levels.js` so marking an outcome in any interactive chart tab immediately re-renders the EOD Forecast Scorecard on the Daily Levels view in real-time.
  - Added retroactive legacy log migration in `loadScorecardHistory()` to automatically restore any historical reviews logged under legacy keys.
- **Files Modified**: `btc_interactive_chart.html`, `gold_interactive_chart.html`, `sp500_interactive_chart.html`, `nifty_interactive_chart.html`, `js/ui/levels.js`, `sw.js`, `version`, `README.md`

### v2.3.86 — 29 Sep 2026 — Multi-Asset Interactive Chart Parity: Bottom Replay Bar, Price Sorting, Strict Action Colors & Robust Scorecard Sync

- **Option A Bottom Replay Bar (`btc_interactive_chart.html`, `gold_interactive_chart.html`, `sp500_interactive_chart.html`, `nifty_interactive_chart.html`)**:
  - Floating 4-button pill bar anchored at bottom center of the chart viewport:
    - `[ ⏪ Start ]`: Instantly cuts candlestick history back to the timestamp of the selected AI Briefing vertical run.
    - `[ ◀ Step ]`: Steps backward by 1 candle bar.
    - `[ ▶ Play / ⏸ Pause ]`: Auto-plays developing candle bars forward at a steady 1.2s cadence.
    - `[ Step ▶ ]`: Steps forward by 1 candle bar.
  - Candle series telemetry, live OHLC header, proximity badges, and vertical line overlays automatically sync with the replay playback cursor.
  - Snapping to live (`🎯 Snap to Live`) or selecting a briefing run automatically exits replay mode safely.
- **Trigger Price Descending Sort & Scroll Lock**:
  - Sorted right-side trading level cards in descending order of trigger price across BTC, Gold, S&P 500, and Nifty 50 so levels intuitively align from high to low.
  - Preserved `levelsSection.scrollTop` across 15s auto-refresh ticks to prevent jarring scroll jumps while reviewing trade logic.
- **Strict Setup Action Colors**:
  - Forced bullish green (`#10b981`) for `[KB...]`, `[B...]`, buy, or long setups.
  - Forced bearish red (`#f43f5e`) for `[KS...]`, `[S...]`, sell, or short setups.
- **Scorecard Persistence ID Normalization & Attribute Selectors**:
  - Standardized unique scorecard IDs (`{asset}_{tag}_{price}`) and replaced fragile index-based lookups with `data-level-id`, `data-pill`, `data-btn-worked`, and `data-btn-failed` attribute selectors.
  - Added fuzzy key fallback normalization in `getSavedOutcome()` to ensure logged outcomes persist reliably across sessions and briefings.
- **Files Modified**: `btc_interactive_chart.html`, `gold_interactive_chart.html`, `sp500_interactive_chart.html`, `nifty_interactive_chart.html`, `README.md`

### v2.3.87 — 05 Oct 2026 — EUR/USD AI Briefing Runner Fix & Localhost Price Fallback

- **EUR/USD AI Briefing Runner (`eurusd_intraday_briefing.ps1`)**:
  - Replaced broken positional `agyExe print` invocation with the standard `run_agy_prompt.py` wrapper, resolving silent failure where briefings failed in 10s and left plans stuck at 01:11 AM.
  - Fixed regex extraction in `eurusd_intraday_briefing.ps1` for markdown-formatted `Live Spot` and `Day High`/`Day Low` values.
  - Synchronized fresh 09:46 AM EUR/USD tactical trading levels into `js/data/eurusd_daily_plan.js`.
- **Localhost Fallback Handling (`js/ui/levels.js`)**:
  - Added graceful fallback to latest candle close (`window.eurusdCandles`, `goldCandles`, `sp500Candles`, `btcCandles`) when testing on local Python HTTP servers where `/api/livePrices` returns 404 and external feeds are CORS-restricted.
- **Files Modified**: `README.md`, `js/ui/levels.js`, `js/data/eurusd_daily_plan.js`

### v2.3.88 — 05 Oct 2026 — Nifty EOD Scorecard Canonical Setups (AI_B1, AI_B2, AI_S1, AI_S2)

- **Nifty Canonical Scorecard Setups (`js/ui/levels.js`, `nifty_interactive_chart.html`)**:
  - Upgraded Nifty tag resolution to map Section 5 tactical setups into 4 canonical scorecard buckets: `AI_B1`, `AI_B2`, `AI_S1`, `AI_S2`.
  - Updated Nifty interactive chart level cards to display `Scorecard (AI_B1):`, `Scorecard (AI_S1):`, etc., and record level outcomes under their respective setup tags.
  - Configured EOD Forecast Scorecard table on the Daily Levels dashboard (`index.html`) to display `AI_B1`, `AI_B2`, `AI_S1`, `AI_S2` as primary rows, while preserving non-empty legacy channel tags (`BT`, `SM`, `CETA`) and purging the generic `AI` tag.
- **Files Modified**: `js/ui/levels.js`, `nifty_interactive_chart.html`, `README.md`

### v2.3.89 — 05 Oct 2026 — Vantage Position Sizer Contract Size Multiplier & Lot Precision Fix

- **Vantage Position Sizer Contract Size Architecture (`vantage_position_calculator.html`)**:
  - Fixed position sizing calculation bug where standard CFD lot sizing assumed 1 unit per lot, causing Gold (XAU) to calculate 1.6 Lots instead of 0.01-0.02 Lots.
  - Integrated `contractSize` (units per 1 standard lot) across all factory presets: Gold `XAU` (100 oz), Forex `EURUSD`/`GBPUSD`/`USDJPY` (100,000 units), `ETH` (10 ETH), and `BTC` (1 BTC).
  - Added `Contract Size (Units/Lot)` input field to Section 1 Account & Asset Configuration.
  - Added `Contract Sz` editable column to the Config Master Table modal with automatic localStorage backward compatibility and hydration.
  - Updated calculation formulas: Risk per lot = `slRiskDist * contractSize`, Tradable lots = `floor(maxLoss / riskPerLot / lotStep) * lotStep`, Notional = `lots * contractSize * price`, and margin/cost metrics accordingly.
  - Added informative sub-hint showing exact unrounded lots alongside rounded tradable lots, plus cheat sheet documentation on broker contract sizes.
- **Files Modified**: `vantage_position_calculator.html`, `README.md`

### v2.3.90 — 05 Oct 2026 — Fix SyntaxError in levels.js Restoring App Module Loading & User Login

- **Syntax Error & Login Blocker Patch (`js/ui/levels.js`)**:
  - Restored missing `} catch (e) { ... }` block in `runSilentLiveEvaluation()` around Coinbase BTC price fetch.
  - Resolves `Uncaught SyntaxError: Missing catch or finally after try` that broke ES module loading in `app.js` and blocked Firebase authentication, login screens, and UI initialization.
- **Cleaned Obsolete Stylesheet Links (`index.html`)**:
  - Removed 5 non-existent stylesheet link tags (`css/main.css`, `css/components.css`, `css/theme.css`, `css/checklist.css`, `css/aicoach.css`) eliminating 404 network errors in the DevTools console.
- **Files Modified**: `js/ui/levels.js`, `index.html`, `README.md`

### v2.3.91 — 05 Oct 2026 — Fix BTC Watchdog Infinite Trigger Loop & Lock Anchor Persistence

- **BTC AI Watchdog Daemon Fix (`C:\Nitish\ClaudeApps\Utilities\Bitcoin Setup\btc_watchdog.py`)**:
  - Relocated `write_lock_file_atomic()` execution before returning from `run_briefing_script()`.
  - Resolved unreachable code bug where successful briefing runs returned `True` without updating `btc_watchdog_trigger.json`, causing the spot price anchor to remain permanently stuck at $84,500 and continuously firing emergency overrides every 15 minutes.
  - Reset BTC lock file with current spot price (~$85,999) and active 60-minute cooldown window.
  - Re-synced prediction accuracy stats for active levels in `js/data/prediction_accuracy_data.js`.
### v2.3.92 — 08 Oct 2026 — TradingView Style IST Vertical Session Break Separators Across Interactive Charts

- **TradingView Session Breaks in IST (`nifty_interactive_chart.html`, `gold_interactive_chart.html`, `eurusd_interactive_chart.html`, `sp500_interactive_chart.html`, `btc_interactive_chart.html`)**:
  - Implemented automatic vertical session break separators on the interactive chart overlay canvas (`vlines-canvas`) rendered in IST time (UTC +05:30).
  - Detects session transitions (IST day boundaries) across all candles in `currentCandlesArray` and draws TradingView-style 1px dotted vertical lines (`rgba(148, 163, 184, 0.35)`).
  - Renders a clean IST day/date badge (e.g., `Mon, 25 Sep`) anchored at the bottom of each vertical separator.
  - Session breaks remain active and visible unconditionally across chart pan/zoom operations.
- **Files Modified**: `nifty_interactive_chart.html`, `gold_interactive_chart.html`, `eurusd_interactive_chart.html`, `sp500_interactive_chart.html`, `btc_interactive_chart.html`, `README.md`

### v2.3.94 — 08 Oct 2026 — Un-truncated Full Text Display in Revision Swipeable Cards

- **Revision Tab Card Text Truncation Patch (`js/ui/revision.js`)**:
  - Removed `-webkit-line-clamp: 4` and `overflow: hidden` from `.revision-card-text` in swipeable cards.
  - Ensures the full un-truncated text of notes is rendered directly inside the card container.
  - Retains vertical internal scrolling (`overflow-y: auto`) on `.revision-card` for long observations while keeping horizontal swipe gestures intact.
- **Files Modified**: `js/ui/revision.js`, `README.md`

### v2.3.95 — 08 Oct 2026 — Asset-Specific Session Break Timing Realignment

- **Asset-Specific Session Break Timing (`nifty_interactive_chart.html`, `gold_interactive_chart.html`, `eurusd_interactive_chart.html`, `sp500_interactive_chart.html`, `btc_interactive_chart.html`)**:
  - **NIFTY 50**: Aligned session break trigger to the first candle of the trading day at/after **09:15 AM IST** (labeled `Mon, 25 Sep • 09:15 IST`).
  - **GOLD & EURUSD**: Aligned session break trigger to **00:00 AM IST** Midnight day rollover (labeled `Mon, 25 Sep • 00:00 IST`).
  - **BTC**: Aligned session break trigger to **00:00 AM IST** Midnight 24/7 rollover (labeled `Mon, 25 Sep • 00:00 IST`).
  - **S&P 500 (US Equities)**: Realigned session break trigger to **US Market Open at 07:00 PM / 08:00 PM IST** (`19:00-20:00 IST` window), resolving invalid mid-session midnight breaks during US trading hours.
- **Files Modified**: `nifty_interactive_chart.html`, `gold_interactive_chart.html`, `eurusd_interactive_chart.html`, `sp500_interactive_chart.html`, `btc_interactive_chart.html`, `README.md`

### v2.3.96 — 08 Oct 2026 — Dynamic Price Line Styles: Solid for B* / S*, Dotted for Prefixed #B* / #S*

- **Tag-Aware Line Styling (`nifty_interactive_chart.html`, `gold_interactive_chart.html`, `eurusd_interactive_chart.html`, `sp500_interactive_chart.html`, `btc_interactive_chart.html`)**:
  - Implemented intuitive string pattern matching for drawn level IDs/tags:
    - **Solid Lines (`LineStyle.Solid`, width 2)**: For direct action level tags starting with `B` or `S` (e.g. `B1`, `B2`, `S1`, `BUY_1`, `SELL_ZONE`).
    - **Dotted Lines (`LineStyle.Dotted`, width 1)**: For prefixed setup level tags containing non-empty prefix before `B` or `S` (e.g. `AI_B1`, `AI_S1`, `SM_B1`, `BT_S2`, `CETA_B1`, `#B1`).
    - **Dashed Lines (`LineStyle.Dashed`, width 1)**: Fallback style for other key levels (e.g. `PDH`, `PDL`, `VWAP`).
- **Files Modified**: `nifty_interactive_chart.html`, `gold_interactive_chart.html`, `eurusd_interactive_chart.html`, `sp500_interactive_chart.html`, `btc_interactive_chart.html`, `README.md`

### v2.3.97 — 09 Oct 2026 — Bitcoin SSL Long-Liquidation Cascade & BSL Short-Squeeze Integration (Option C)

- **Bitcoin Leverage Liquidity Level Descriptions (`btc_interactive_chart.html`)**:
  - Integrated explicit **Sell-Side Liquidity (SSL) — Long Liquidation Cascade Floor** (`[S2]`, `[KS2]`) and **Buy-Side Liquidity (BSL) — Short Squeeze Expansion Trigger** (`[B2]`, `[KB2]`) documentation in Bitcoin level cards and confirmation price action descriptions.
- **Files Modified**: `btc_interactive_chart.html`, `README.md`

### v2.3.98 — 09 Oct 2026 — S&P 500 Watchdog Smart Catch-Up Guard & Automated Recovery

- **S&P 500 Watchdog Catch-Up Guard (`C:\Nitish\ClaudeApps\Utilities\SP500 Setup\sp500_watchdog.py`)**:
  - Implemented smart first-run catch-up detection for S&P 500: if the laptop was asleep during the 07:00 PM – 07:14 PM IST opening bell window, the watchdog now automatically triggers a `"Smart Catch-Up Run (First US Session Run of the Day)"` the moment the machine wakes up in the evening.
  - Executed manual Ad-Hoc Copilot run generating and publishing today's S&P 500 AI Briefing & Levels (`SP_B1`, `SP_B2`, `SP_S1`, `SP_S2`) at Spot $7792.52.
### v2.4.00 — 09 Oct 2026 — Resilient 3-Layer 15–30 Day BTC Depth Architecture (ISP/Geo-Block Bypass)

- **Resilient Multi-Layer 15–30 Day BTC Depth Architecture (`btc_interactive_chart.html`, `api/marketCandles.js`)**:
  - **Root Cause Resolution**: Identified that on Indian ISPs (Airtel, Jio, etc.), `api.binance.com` is DNS-blocked, causing direct browser fetches to silently drop to the Coinbase fallback. Because Coinbase was unchained, it returned only 350 bars ($\approx 3.1$ days, halting right at Oct 6th).
  - **3-Layer Failover Pipeline**:
    1. **Primary**: Direct Binance 2-batch chained fetch (2,000 bars = 20.8 days).
    2. **Secondary (ISP Bypass)**: Unblocked server-side `/api/marketCandles?symbol=BTC` running on Vercel US infrastructure, loading up to 2,882 continuous bars (30 full days) via Yahoo Finance or Binance.
    3. **Tertiary**: Direct Coinbase multi-batch chained across 5 `start`/`end` ISO chunks (1,550 bars = 16.1 days).
  - **Dynamic Feed Attribution**: Telemetry badge now displays real active upstream feed (`● BINANCE LIVE`, `● VERCEL_YAHOO_FINANCE LIVE`, or `● COINBASE LIVE`).
### v2.4.01 — 10 Oct 2026 — Dedicated Bitcoin Historical Briefings Dataset for Interactive Charts

- **Dedicated Bitcoin Historical Briefings Feed (`js/data/btc_historical_briefings.js`, `btc_interactive_chart.html`, `C:\Nitish\ClaudeApps\Utilities\Bitcoin Setup\btc_copilot_main.py`)**:
  - **Decoupled Historical Dataset**: Extracted and compiled 116 historical AI briefings dating back to Sept 20th into a dedicated `btc_historical_briefings.js` dataset for `btc_interactive_chart.html`.
  - **Interactive Chart Vertical Lines & Badges**: The interactive chart now renders all 116 historical vertical dashed lines, time badges, and briefing selection pills across the full 20-day timeline.
  - **Isolated Levels Tab**: The main journal app's Levels Tab remains completely unaffected and lightweight, reading only the standard 24-hour tactical plan from `btc_daily_plan.js`.
  - **Copilot Auto-Sync**: Updated `btc_copilot_main.py` to automatically append each new briefing to `btc_historical_briefings.js` (retaining up to 200 runs / 30 days) during every copilot run.
### v2.4.02 — 10 Oct 2026 — 1-Month Unified Historical Depth Across All Interactive Charts (NIFTY, GOLD, SP500, EURUSD, BTC)

- **Decoupled 2-Tier Architecture Across All 5 Assets**:
  - Implemented uniform 1-month historical depth for all interactive charts (`NIFTY`, `GOLD`, `SP500`, `EURUSD`, `BTC`), completely decoupled from the main trade journal (`index.html`) Levels Tab to keep daily execution clean and lightweight.
- **Dedicated Historical Briefings Datasets**:
  - Extracted and compiled 30+ days of AI briefings from Git commits into dedicated companion files:
    - `nifty_historical_briefings.js` (180 historical briefings)
    - `gold_historical_briefings.js` (201 historical briefings)
    - `sp500_historical_briefings.js` (141 historical briefings)
    - `eurusd_historical_briefings.js` (6 historical briefings, full lifecycle since inception)
    - `btc_historical_briefings.js` (116 historical briefings)
- **Interactive Charts Multi-Day Timeline & Pill Navigation**:
  - Upgraded `nifty_interactive_chart.html`, `gold_interactive_chart.html`, `sp500_interactive_chart.html`, `eurusd_interactive_chart.html`, and `btc_interactive_chart.html` to load their companion historical datasets.
  - Interactive charts render vertical dashed lines with time badges for all historical briefings across the entire month.
  - Clicking any vertical line or briefing selection pill instantly parses and renders that exact run's historical support/resistance levels, order blocks, and trade cards.
- **30-Day Candlestick Feeds & API Expansion**:
  - **NIFTY**: Enhanced `api/marketCandles.js` to query Yahoo Finance `^NSEI` (1,501 5m bars = 1 full month), seamlessly merging live Upstox intraday bars on top for the active session.
  - **GOLD**: Expanded Vantage MT5 SQLite export in `market_data_store.py` and `vantage_candle_exporter.py` from 200 bars to 2,800 15m bars (~30 days) and 3,500 5m bars directly into `gold_candles.js`.
  - **S&P 500 & EUR/USD**: Expanded Yahoo Finance endpoints in `api/marketCandles.js` to default to `range=1mo` and extended client lookback cutoffs to 35 days.
- **Automated Copilot Sync Hook**:
  - Updated centralized `C:\Nitish\ClaudeApps\Utilities\sync_briefing_to_daily_plan.py` to automatically append new briefings into `*_historical_briefings.js` (retaining up to 200 runs / ~30-45 days) whenever a briefing is published for ANY asset.
- **PWA Cache (`sw.js`)**:
  - Added all companion `*_historical_briefings.js` files to `ASSETS` cache in `sw.js` for seamless offline viewing on mobile devices.
- **Files Modified**: `api/marketCandles.js`, `nifty_interactive_chart.html`, `gold_interactive_chart.html`, `sp500_interactive_chart.html`, `eurusd_interactive_chart.html`, `js/data/*_historical_briefings.js`, `sw.js`, `README.md`

### v2.4.04 — 10 Oct 2026 — Technical Indicators Menu: 9 EMA & Volume Integration Across Interactive Charts

- **Toolbar Indicators Dropdown (`[📊 Indicators ▾]`)**:
  - Implemented a clean, modern dropdown menu in the top-right toolbar across all 5 asset interactive charts (`btc`, `gold`, `nifty`, `sp500`, `eurusd`).
  - Features active indicator styling (sky-blue highlight when active) with smooth click outside dismissal.
- **9 EMA Indicator (All 5 Assets)**:
  - **Enabled by default** across all 5 interactive charts (`#38bdf8`, 2px smooth overlay).
  - Calculated client-side from 5M candle close prices using recursive EMA mathematical formula.
  - **Telemetry Pill**: Integrated dynamic `EMA: <val>` badge into the interactive OHLC header bar that updates on crosshair hover and live candle ticks.
  - Preference persisted across sessions via `localStorage` (`indicator_ema9_enabled`).
- **Volume Histogram (BTC & Gold Only)**:
  - Scoped strictly to Bitcoin and Gold interactive charts where authentic market volume is available; omitted from Nifty, S&P 500, and EUR/USD.
  - **Disabled by default** with user-toggleable checkbox in the Indicators dropdown.
  - Overlay histogram series anchored to the bottom 18% of the chart canvas (`scaleMargins: { top: 0.82, bottom: 0 }`, overlay `priceScaleId: ''`) without impacting candle vertical scale.
  - Dynamic bullish/bearish color coding (`#10b981` / `#f43f5e`) matching bar direction.
  - **Telemetry Pill**: Displays dynamic `Vol: <formatted>` badge in the OHLC header bar.
  - Preference persisted across sessions via `localStorage` (`indicator_volume_enabled_btc`, `indicator_volume_enabled_gold`).
- **Replay Mode & Live Auto-Refresh Synchronization**:
  - Fully synced across initial data bootstrap, live auto-refreshes (15s polling / delta feeds), and all 5 Replay Mode controls (Jump to Start, Step Back, Play/Pause, Step Forward, Exit Replay).
- **Backend API Volume Field Parsing (`api/marketCandles.js`)**:
  - Enhanced Yahoo Finance parser and Binance kline mapper to extract and forward candle volume metrics.
- **Files Modified**: `api/marketCandles.js`, `btc_interactive_chart.html`, `gold_interactive_chart.html`, `nifty_interactive_chart.html`, `sp500_interactive_chart.html`, `eurusd_interactive_chart.html`, `README.md`

















### Centralized Master Configuration (`js/config.js`) & Asset Bridge Synchronization (2026-10-30)
- **Single Source of Truth (`js/config.js`)**:
  - Centralized all system-level defaults, asset thresholds, R:R baselines, candle close repeat timers, security policies, and sequence rules into `js/config.js`.
  - Thoroughly documented with in-file comments explaining operational flow, load order, and consumption patterns across the app.
  - Zero-latency synchronous loading via `<script src="js/config.js"></script>`, ensuring instantaneous availability before charts or DOM modules render.
  - Preserved backward-compatibility aliases (`window.rrConfig` and `window.assetParamsConfig`) so legacy scripts continue functioning seamlessly.
- **App & Service Integration**:
  - `candleTimers.js`: `DEFAULT_CANDLE_TIMER_SETTINGS` now reads defaults directly from `window.APP_CONFIG.candleTimers`.
  - `trade-security.js`: Passcode lockout duration, 5-tap secret toggle threshold, and reset timers read from `window.APP_CONFIG.security`.
  - `settings.js`: Trade log inactivity timer reads from `window.APP_CONFIG.security.inactivityTimeoutMs`.
  - Standalone Charts (`btc`, `eurusd`, `gold`, `nifty`, `sensex`, `sp500`): Updated to load `js/config.js` alongside `rr_config.js`.
- **Automated Desktop Bridge Synchronization**:
  - Enhanced `Utilities/sync_briefing_to_daily_plan.py` (`sync_rr_configs`) to synchronize asset thresholds and R:R baselines from desktop `config_<asset>.txt` into both `js/data/rr_config.js` and `js/config.js`.
- **Files Modified / Added**: `js/config.js` (NEW), `js/data/rr_config.js`, `index.html`, `js/services/candleTimers.js`, `js/ui/settings.js`, `trade-security.js`, `btc_interactive_chart.html`, `eurusd_interactive_chart.html`, `gold_interactive_chart.html`, `nifty_interactive_chart.html`, `sensex_interactive_chart.html`, `sp500_interactive_chart.html`, `README.md`.


### v2.4.05 — 10 Nov 2026 — NIFTY 5M Level-Close Multimodal AI Trade Decision Engine & Review Log

- **Directional 5M Close Trigger + 30-Minute Cooldown (`js/services/niftyAiDecisions.js`)**:
  - Extends NIFTY's 5-minute level-crossing monitor (`checkCandleCloseCrossings` in `nifty_interactive_chart.html` and session scanner in `levels.js`) to detect when a 5M candle closes **above** a Buy level (`[B1]`, `[B2]`, `[KB1]`, `[KB2]`) or **below** a Sell level (`[S1]`, `[S2]`, `[KS1]`, `[KS2]`).
  - Triggers an AI trade evaluation on the **first 5M close** across the level, or after a configurable **30-minute cooldown** (`AI_EVAL_COOLDOWN_MINS=30` in `config_nifty.txt`, bridged to `js/data/rr_config.js` and `js/config.js`) from the last AI call on that level.
- **Multimodal Chart Screenshot + SMC Telemetry Evaluation (`api/evaluateNiftyTrade.js`)**:
  - Captures a PNG snapshot of the current 5M chart (`chart.takeScreenshot()` or offscreen 5M canvas with 9 EMA, Entry, TP1, and SL overlays) alongside full market telemetry: 5M candle body/wick anatomy, 9 EMA distance, 15M ORB range, Day High/Low, TP1/SL R:R ratio, and the original briefing thesis.
  - Evaluates via Gemini Flash Vision (`gemini-3-flash-preview` / `gemini-3.6-flash` / `gemini-3.5-flash`) with an automatic deterministic SMC candle-anatomy fallback when offline.
- **Automated Outcome Resolution (TP on TP1 Hit / SL) & Points Tracking**:
  - Automatically monitors subsequent 5M candles and live ticks to mark `Outcome` as **`TP`** as soon as **`TP1`** is hit, or **`SL`** if Stop Loss is hit first.
  - Calculates and logs **`Points Captured / Lost`** (`+pts` on TP1 hit, `-pts` on SL hit, plus live floating points while `PENDING`).
- **Default-Collapsed Review Section in Levels Tab (`index.html`, `js/ui/levels.js`)**:
  - Added `#ai-trade-decisions-panel` (`🤖 AI 5M Level-Close Trade Decisions`, collapsed by default) inside the **Levels** tab with columns: `Time / Level`, `Trade Decision (YES/NO)`, `Type (BUY/SELL)`, `Outcome (TP1 / SL)`, `Points Captured / Lost`, and `Logic Behind Decision` (with interactive `🖼️ Chart` snapshot modal and `⚡ Scan 5M Session` button).
- **Files Modified / Added**: `api/evaluateNiftyTrade.js` (NEW), `js/services/niftyAiDecisions.js` (NEW), `nifty_interactive_chart.html`, `index.html`, `js/ui/levels.js`, `js/data/rr_config.js`, `js/config.js`, `README.md`.


### v2.4.06 — 11 Nov 2026 — Fix NIFTY 5M AI Trade Decisions Scanner, Time-Aligned Briefings & Auto-Scan

- **Root Cause Fixes in AI Decisions Pipeline (`js/services/niftyAiDecisions.js`, `js/ui/levels.js`, `api/evaluateNiftyTrade.js`)**:
  - Fixed `scanSessionCandlesForLevels` signature handling to support both `{ candles5m, levels }` object and positional `(candles, levelsList)` calls.
  - Added time-aware briefing matching in `scanSessionCandlesForLevels` so each 5M candle is evaluated against the exact intraday briefing active at that bar's close timestamp.
  - Fixed `levels.js` live 5M candle fetching via `window.NiftyAiDecisions.fetchSession5mCandles()` pointing to `/api/marketCandles?symbol=NIFTY&date=YYYY-MM-DD` (replacing the dead `/api/fetch5mCandles` URL) and enabled background auto-scanning when loading/polling the Levels tab.
  - Aligned record property names (`tradeType`/`type`, `tag`/`levelTag`, `timeDisplay`/`candleTimeIst`, `entryPrice`/`closePrice`, `outcomeTime`/`resolvedTimeIst`, `livePoints`/`floatingPoints`) and added live spot-price resolution in `evaluatePendingOutcomes({ currentPrice })`.
  - Fixed IST timestamp formatting for `14:30–15:29 IST` candles (`09:00–09:59 UTC`) by converting unshifted UTC Unix epochs strictly with `timeZone: 'Asia/Kolkata'`.
- **NIFTY Data Sync (`Utilities/sync_briefing_to_daily_plan.py`, `js/data/nifty_candles.js`)**:
  - Updated `sync_briefing_to_daily_plan.py` to execute `sync_nifty_candles()` before `export_nifty_candles_js()`, backfilling 1,570 missing 1M bars and updating `nifty_candles.js` through `2026-11-11`.
- **Files Modified**: `js/services/niftyAiDecisions.js`, `js/ui/levels.js`, `api/evaluateNiftyTrade.js`, `js/data/nifty_candles.js`, `sw.js`, `README.md`, `version`.


### v2.4.07 — 11 Nov 2026 — Minimum 1:2 R:R Filter, Future-Level Leak Fix & Paginated AI Decisions Table

- **Configurable Minimum `1:2` Risk:Reward Entry Filter (`config_nifty.txt` → `rr_config.js`, `niftyAiDecisions.js`, `api/evaluateNiftyTrade.js`)**:
  - Added `MIN_AI_TRADE_RR=2.0` to `C:\Nitish\ClaudeApps\Utilities\Nifty\config_nifty.txt` and `Nifty Predictions\config_nifty.txt` and synced via `sync_briefing_to_daily_plan.py` into `js/data/rr_config.js` and `js/config.js`.
  - Updated `parseTp1AndSl()` to compute **directional** risk/reward relative to `BUY` / `SELL` orientation (returning `rrRatio = 0` if close has already blown past TP1 or SL is inverted).
  - Enforced `applyMinRiskRewardGate()` / `enforceMinRiskReward()` uniformly across Gemini Vision API, serverless `/api/evaluateNiftyTrade`, and deterministic SMC fallback so setups below `1:2.0` R:R are automatically rejected (`NO`), while `YES TP:SL` & `Net Pts` header badges track taken (`YES`) trades cleanly.
  - Added one-time `niftyAiDecisionsSchemaVersion` (`v2_min_rr2`) cache reset so stale legacy pre-filter rows clear automatically on reload.
- **Fix 68-Entry Future-Level Leak (`js/ui/levels.js`)**:
  - Excluded synced `lvl-plan-*` / `AI Briefing` cards (which lack `.timestamp` in `allLevels`) from `manualLevels` in `runNifty5mDecisionsSessionScan()`, preventing future afternoon levels from leaking onto morning 5M bars and eliminating the 68-entry row explosion (`68 → 16` valid time-aligned evaluations on `11 Nov 2026`).
- **Paginated & Responsive AI Decisions Log Table (`index.html`, `js/ui/levels.js`)**:
  - Replaced the vertical `420px` infinite-scroll box with clean **8-rows-per-page pagination** (`◀ Prev`, `Page X / Y`, `Next ▶`), outcome filter options (`TP`, `SL`, `PENDING`), `R:R` badge display per row, and crisp `white-space: nowrap` alignment for mobile readability.
- **Files Modified**: `api/evaluateNiftyTrade.js`, `js/services/niftyAiDecisions.js`, `js/ui/levels.js`, `index.html`, `js/data/rr_config.js`, `js/config.js`, `sw.js`, `README.md`, `version`.


### v2.4.08 — 01 Dec 2026 — Fix Browser Unresponsiveness / Main-Thread Freeze in NIFTY 5M AI Decisions Scanner

- **Eliminated Main-Thread UI Freeze on App Load & Polling (`js/services/niftyAiDecisions.js`)**:
  - Replaced repeated per-candle `Date.prototype.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })` (`Intl.DateTimeFormat`) allocations in `getCandleSessionDateKey()` with O(1) fixed UTC+05:30 arithmetic (~200x faster, zero mismatches) and hoisted cached `Intl.DateTimeFormat` singletons for IST display formatting.
  - Optimized `evaluatePendingOutcomes()` to fast-exit when no decisions are `PENDING` and pre-group candles by session once in O(N) instead of O(D × N) filtering over already-resolved decisions (~6,000x faster: `~9,000ms → 1.5ms` with 150 stored decisions and 1,426 candles).
  - Added in-memory caching for `decisionsLog` and `cooldownMap` (auto-invalidated on writes and cross-tab `storage` events) to avoid re-parsing multi-MB base64 screenshot JSON from `localStorage` on every candle iteration.
  - Updated `scanSessionCandlesForLevels()` to skip redundant per-bar `evaluatePendingOutcomes()` calls inside the loop (running once at end), use O(1) `Set` lookup for existing decision IDs, and periodically yield to the browser event loop via `setTimeout(0)` so UI input and painting remain responsive.
- **Unauthenticated Startup Guard & Cache Delivery (`js/services/ai.js`, `js/ui/levels.js`, `sw.js`, `index.html`)**:
  - Guarded `loadGeminiKey()` and `loadGoogleApiKey()` in `js/services/ai.js` against null `state.currentUser`.
  - Deferred `maybeAutoScanNifty5mDecisions()` until the user is authenticated (`auth-changed` listener), preventing premature background scans on the login screen.
  - Added `js/services/niftyAiDecisions.js` to `NETWORK_FIRST_FILES` in `sw.js` and bumped the cache-busting query string in `index.html` (`?v=20261201`) so clients receive the fix immediately.
- **Files Modified**: `js/services/niftyAiDecisions.js`, `js/services/ai.js`, `js/ui/levels.js`, `sw.js`, `index.html`, `README.md`, `version`.


### v2.4.09 — 02 Dec 2026 — Multi-Asset Briefing Backfill & AI Model Cutover (`claude-sonnet-5-5-medium`)

- **AI Model Cutover (`Utilities/central_config.json`)**:
  - Updated `agy_default_model` to `claude-sonnet-5-5-medium` with automatic failover chain `["gemini-4-hydrogen-medium", "gemini-4-neon-medium", "gemini-4-carbon-medium"]` based on the 8-run zero-lookahead NIFTY benchmark (`41.1s` avg latency, `+259.0 pts` PRIMARY net points, `64.3%` WR).
- **Multi-Asset Levels & Historical Backfill (`js/data/*`)**:
  - Backfilled all `13` NIFTY runs from `2026-12-01` (`09:16–15:53 IST`) using `claude-sonnet-5-5-medium` into `nifty_historical_briefings.js` while keeping live `2026-12-02` NIFTY levels active at the top of `nifty_daily_plan.js`.
  - Synced fresh `2026-12-02` briefings and levels for **SENSEX** (`sensex_daily_plan.js`), **EUR/USD** (`eurusd_daily_plan.js`), alongside live **GOLD**, **BTC**, and **S&P 500** plans.
- **Files Modified**: `js/data/nifty_daily_plan.js`, `js/data/nifty_historical_briefings.js`, `js/data/nifty_candles.js`, `js/data/sensex_daily_plan.js`, `js/data/sensex_candles.js`, `js/data/eurusd_daily_plan.js`, `js/data/prediction_accuracy_data.js`, `sw.js`, `README.md`, `version`.
