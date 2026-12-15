# PWA and deployment

`vite.config.js` defines the manifest, app shortcuts, precache, and runtime
cache. The service worker is enabled in development and production. Serve
production over HTTPS and use localhost for local testing.

- **Install:** The app exposes the browser prompt in Settings when available.
  It shows an installed state or browser-specific instructions otherwise.
  Install state is managed by `client/hooks/usePWA.js`.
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

## Verify

1. In a Chromium browser, inspect the generated manifest and active service
   worker against the production build. Check the icon and Settings install
   state for that browser.
2. Load a city online, go offline, and reload. Verify that the shell and cached
   weather load. Try an uncached city and check its error state.
3. Change a visible detail in a fresh build and confirm that the new worker
   activates. Keep Safari home-screen behavior as a separate device check.
