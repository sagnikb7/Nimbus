# Working on Nimbus

Nimbus is a React 19 / Vite weather PWA. Express serves local and self-hosted
deployments. Netlify serves the built app and delegates its API calls to the
same server code.

## Start here

- Use pnpm and Node.js 22 or later. Run `pnpm install`, `pnpm dev`, `pnpm test`,
  and `pnpm build` from the repository root.
- Read the relevant guide in [docs/README.md](docs/README.md) and the current
  [tracker](docs/TRACKER.md). Use the
  [verification checklist](docs/dev-workflow.md#verify-in-a-browser) for UI work.
- Default backend tests use stubbed upstream responses and test HTTP handlers
  through loopback. Run `NIMBUS_LIVE_TESTS=1 pnpm test` when checking vendor
  behavior. The optional WeatherAPI key stays in the server environment.

## Where changes belong

| Area | Entry point | Contract or guide |
| --- | --- | --- |
| Weather, saved cities, provider changes | `client/App.jsx`, `client/utils/weatherCache.js` | [Provider behavior](docs/weatherapi.md) |
| Layout, search, and weather details | `client/App.css`, `client/components/` | [Responsive rules](docs/dev-workflow.md#responsive-layout) |
| API and vendor mapping | `server/routes/weather-response.js`, `server/adapters/` | [Neutral schema](server/adapters/README.md) |
| Browser install and offline behavior | `vite.config.js`, `client/hooks/usePWA.js` | [PWA guide](docs/pwa.md) |
| Mood, particles, and animation | `client/utils/atmosphere.js`, `client/components/WeatherParticles.jsx` | [Visual behavior](docs/dynamic-weather.md) |

## Preserve these contracts

- Keep vendor payloads and credentials behind the adapters. Stamp data with
  the serving provider and let the UI render forecast length and optional
  fields from the response.
- Saved cities support provider-specific place names and legacy saved entries.
  Keep the location key, original lookup query, and provider stamp distinct.
  Unpinned cities are evicted in insertion order at the five-city limit.
- Keep autocomplete browser-direct with attribution. Keep search, scrollable
  the dashboard content in one scroll area, and the dock in its own row.
- For all hosts, change the shared weather response handler before changing
  Express or Netlify wrappers. Cover a regression where it occurs.
- Put task status in the tracker, durable rationale in the decision log, and
  operational detail in the relevant guide. Link to the source of truth.
