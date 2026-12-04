# Frontend notification integration

This branch integrates the backend notification contract reviewed at backend PR #20, head `c0670b19e1ff7238c92a5a07f10a6d1709e451dd`. It does not enable Production push. The backend transport connection security correction and integrated browser/device review remain release prerequisites.

## Configuration

Server-only variables:

- `CARETEKK_WEB_PUSH_ENABLED=false` by default. Set true only in an authorized test/release environment.
- `VAPID_PUBLIC_KEY`: URL-safe base64, uncompressed 65-byte P-256 public key corresponding to the backend VAPID key. No private key belongs in the frontend environment.
- `CARETEKK_BFF_PROXY_SECRET`: same server secret as the backend; never expose with `NEXT_PUBLIC_` or include it in browser requests.
- `NEXT_PUBLIC_APP_URL`: the exact browser origin for the environment. Set explicitly for staging/Production. Backend CORS/CSRF trusted origins must include it. Keep staging keys, origins, accounts and database separate from Production.

`GET /api/notification-config` exposes only enabled status and the public key. Incomplete configuration keeps the Profile panel hidden. No permission request, subscription creation or backend preference query occurs automatically.

## User flow

Patients and doctors see a notification panel on their existing Profile page when configured. Email reminder preference, push reminder category and consultation category preferences save independently. Push consent is independent of marketing consent. Enabling this device requests permission directly from the button click, creates or reconnects its subscription, registers its keys, then explicitly enables account push consent. Denial/unsupported browsers retain email controls. Safari on iOS/iPadOS may require a Home Screen installation. Enabling push requires Web Locks support so setup and auth mutations can be serialized across tabs. Every settings mutation checks the current authenticated user against the rendered account before proceeding.

Turning off this device unsubscribes locally and revokes its endpoint on the backend. Pausing all devices changes account consent, while removing a listed device revokes only that backend subscription. Logout unsubscribes and closes displayed alerts before posting the current device endpoint to backend logout. It does not revoke other devices or change account-wide preferences. Failed cleanup/logout is reported and the UI does not claim a successful sign-out. Login/account switching invalidates the previous local subscription; no automatic ownership transfer or permission prompt occurs. The browser stores only a push owner user ID, not endpoint keys or auth credentials.

## BFF boundary

The notification namespace exposes only the documented preference/subscription/resolve routes and methods. Mutations require the configured browser origin (or same-origin Referer fallback) and reject cross-site fetch metadata. Incoming `X-Caretekk-BFF-Secret` and `X-Forwarded-Origin` are always removed. Only after origin validation does the server supply its own secret and forwarded origin. Backend origin/CSRF enforcement remains enabled. API responses are no-store. The same local origin check applies to logout.

## Service worker

The existing worker/cache policy is retained. Push payload text, URLs and medical details are ignored. An event UUID is resolved through the authenticated, no-store BFF before showing fixed generic text, with the event UUID as the deduplication tag. Clicks re-resolve authorization and allow only the known appointment/messages paths, then focus/navigate a same-origin window or open one. Failed resolution falls back to the protected dashboard on click.

Worker API requests use canonical frontend URLs without a trailing slash while continuing to reject redirects. A 401 triggers one shared cookie refresh through `/api/auth/refresh`, serialized with login/logout using the existing Web Lock. The event is then resolved again; failed refresh or a different/unauthorized account still suppresses the alert. No token is read into web storage. Other failure statuses do not trigger refresh.

Alerts fail closed when offline, signed out, or unauthorized for the event. This means a signed-in internet connection is required to display a verified alert; offline push display is deliberately not promised. Accepted/in-flight alerts cannot be recalled. Real Web Push provider delivery, locked-device behavior and Safari/Android behavior still require authorized test-device validation. Synthetic subscription tests are not evidence of real provider delivery.

## Release checks

Validate patient and doctor flows, permission granted/denied/unsupported states, device revocation, account switches, logout failure, consent/category changes, generic lock-screen content, authenticated click routing, stale/duplicate events, and hostile/missing-origin BFF requests. Keep the backend transport fix and this frontend branch under review; do not merge to frontend main before release gates pass because that can trigger Vercel Production deployment.

Local validation on December 3, 2026: 247 Vitest tests passed, including 36 focused notification/BFF/cache cases; TypeScript and scoped ESLint passed; the optimized Next.js production build passed with push disabled. Chromium browser QA passed for a 390px patient view, 1280px doctor view and unsupported-push 768px view, using a synthetic local HTTP backend and simulated Push APIs. This covers permission denial, explicit opt-in, preferences, per-device disable, failed/successful logout, stale-account mutation rejection and negative origin requests. An isolated PostgreSQL/Django API check separately verified the matching cookie-auth/BFF-header contract, valid subscription registration, foreign-device 404, preference persistence, event resolution and logout revocation. No real provider delivery, VAPID private-key provisioning or Production change occurred.

December 4 worker regression: `node scripts/notification-worker-browser-qa.mjs` exercises the real Chromium service worker against a local HTTP server that enforces canonical redirects and an expired HttpOnly cookie. A test-only message bridge invokes the push handler; notification display is intercepted, so this does not establish provider or physical-device delivery. The deployed pre-fix worker fails this case at the trailing-slash redirect; the corrected worker refreshes the cookie, rechecks the event and requests generic display. The test bridge is added only by the local harness and is never served from the application worker.
