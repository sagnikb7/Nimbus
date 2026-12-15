# PWA and deployment

`vite.config.js` defines the manifest, app shortcuts, precache, and runtime
cache. The service worker is enabled in development and production. Serve
production over HTTPS and use localhost for local testing.

- **Install:** The app exposes the browser prompt in Settings when available.
  It shows an installed state or browser-specific instructions otherwise.
  Install state is managed by `client/hooks/usePWA.js`.
- **Installed colors:** Use the dark app background for the manifest’s
  theme and splash colors. Once Nimbus loads, the page theme color follows
  the selected appearance. Android and the browser control how the system
  bars use those colors. An existing install may need a manifest refresh
  before the new startup color appears.
- **Offline:** Workbox caches the shell and recent successful weather API
  responses. The app also reads saved-city weather from local storage. Fresh
  searches still require the weather API or a matching cached response.
- **Updates:** `vite-plugin-pwa` uses automatic updates. The app also handles
  service-worker readiness and update callbacks in `App.jsx`.
- **Icons:** Update the 512px source icon and run
  `node scripts/generate-icons.js` to regenerate downscaled and maskable assets.
  The manifest currently uses icons and shortcuts.
- **Hosts:** `pnpm build && pnpm start` uses Express. Netlify publishes
  `dist/` and sends API requests to its functions. Cache headers for the
  deployment live in `public/_headers`.

## Share weather

Share opens a portrait preview and a city link. Save the 1080 × 1920 PNG for
WhatsApp Status, then paste the link into the caption or a separate text
status. Nimbus also offers native file sharing when the browser supports it.

City links use `/?lat=22.57&lon=88.36` and open that location on a fresh
visit. The app rounds coordinates to two decimal places for sharing and
leaves the recipient's saved cities list as it was. The weather card is a
snapshot and the link opens the live forecast.

Set `VITE_PUBLIC_URL` at build time to override the public domain. Otherwise,
Nimbus uses its current HTTPS origin and falls back to
`https://nimbus-weather-2026.netlify.app` on local development URLs.

## Verify

1. In a Chromium browser, inspect the generated manifest and active service
   worker against the production build. Check the icon and Settings install
   state for that browser. On Brave for Android, cold-launch Nimbus from the
   home screen and check the gesture bar. Switch between dark and light in
   Settings with the phone’s theme held fixed to see how the browser responds.
2. Load a city online, go offline, and reload. Verify that the shell and cached
   weather load. Try an uncached city and check its error state.
3. Change a visible detail in a fresh build and confirm that the new worker
   activates. Keep Safari home-screen behavior as a separate device check.
4. Export a portrait, copy its city link, and open that link in a fresh
   context and in one with saved cities. Check the displayed city and verify
   that the image exports with the expected dimensions.
