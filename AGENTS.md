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
- For UI work, read [Frontend design rules](docs/frontend-design.md) before
  editing. Reserve hover feedback for actionable controls; passive readings
  should not imply clicks. Reuse the type/shape tokens and verify the live
  result at the reported viewport. The guide records mobile layout exceptions and motion rules.
- Use `pnpm review:diff --base HEAD` for local change reviews and
  `pnpm review:code` for a repository-wide scan. See the
  [code review workflow](docs/dev-workflow.md#code-review).
- Default tests cover client rules, provider mappings, and HTTP handlers. HTTP
  tests bind loopback and stub upstream responses. Run `NIMBUS_LIVE_TESTS=1 pnpm test`
  when checking vendor behavior. The WeatherAPI key stays in the server environment.

## Make a change

- Start with the diff, the relevant guide, and the nearest test. Expand the
  review to the full repository when the task calls for it.
- Reproduce a reported failure when possible. Trace the feature’s real entry
  point and callers before deleting, moving, or sharing code.
- Treat static findings as candidates. Confirm dynamic CSS, framework entry
  points, and provider contracts. Extract shared code when the callers need
  the same behavior. Avoid abstractions that only shorten the diff.
- Keep review findings and behavior changes separate in the handoff. Report
  checks actually run, failures, and device or deployment checks still open.

## Where changes belong

| Area | Entry point | Contract or guide |
| --- | --- | --- |
| Weather, saved cities, provider changes | `client/App.jsx`, `client/utils/weatherCache.js` | [Provider behavior](docs/weatherapi.md) |
| Current weather and saved cities | `client/components/CurrentWeather.jsx`, `client/components/SavedCities.jsx`, `client/App.css` | [Panels and responsive rules](docs/dev-workflow.md#menus-drawers-and-panels) |
| Automatic refresh and freshness | `client/hooks/useAutoRefresh.js`, `client/utils/refreshPolicy.js`, `client/App.jsx` | [Refresh policy](docs/weatherapi.md#freshness-and-refresh) |
| Outdoor recommendation | `client/components/OutdoorWindow.jsx`, `client/utils/outdoorWindow.js` | [Ranking and fixture cases](docs/outdoor-window.md) |
| Hourly dashboard outlook | `client/components/HourlyForecast.jsx`, `client/utils/hourlySummary.js` | [Three-hour summary](docs/weatherapi.md#hourly-dashboard-summary) |
| Metric details and navigation | `client/components/DetailDialog.jsx`, `client/components/WeatherDetailPanel.jsx`, `client/utils/weatherDetailPages.js` | [Responsive rules](docs/dev-workflow.md#responsive-layout) |
| Settings | `client/components/SettingsPanel.jsx`, `client/App.jsx` | [Provider behavior](docs/weatherapi.md) and [shared panels](docs/dev-workflow.md#menus-drawers-and-panels) |
| HTTP handlers and vendor mapping | `server/routes/weather-response.js`, `server/adapters/`, `netlify/functions/` | [Neutral schema](server/adapters/README.md) |
| Browser install and offline behavior | `vite.config.js`, `client/hooks/usePWA.js` | [PWA guide](docs/pwa.md) |
| Weather image and city links | `client/components/SharePanel.jsx`, `client/utils/shareUtils.js`, `client/App.jsx` | [Sharing and public domain](docs/pwa.md#share-weather) |
| Mood, particles, and animation | `client/utils/atmosphere.js`, `client/components/WeatherParticles.jsx` | [Visual behavior](docs/dynamic-weather.md) |

## Preserve these contracts

- Keep vendor payloads and credentials behind the adapters. Stamp data with
  the serving provider and let the UI render forecast length and optional
  fields from the response.
- Saved cities support provider-specific place names and legacy saved entries.
  Keep the location key, original lookup query, and provider stamp distinct.
  Unpinned cities are evicted in insertion order at the five-city limit.
  Shared links take precedence at launch and leave the saved list intact.
- Keep autocomplete browser-direct with attribution. Search and dashboard
  content share a scroll container. Saved cities opens on demand from Current
  weather. Details, Settings, and Share use the shared full-height dialog.
- Keep hourly and daily forecast icons static and respect reduced motion in
  Current weather and dashboard transitions.
- For all hosts, change the shared weather response handler before changing
  Express or Netlify wrappers. Cover a regression where it occurs.
- Put task status in the tracker, durable rationale in the decision log, and
  operational detail in the relevant guide. Link to the source of truth.

## Verify a change

- Run `pnpm exec vitest run <test-path>` for a focused regression, then
  `pnpm check` for the full test suite, build, and browser smoke test.
  Client rule tests sit next to their utilities. API fixtures use
  `server/test/provider-fetch.js`.
- Run `pnpm test:browser` for a production-build smoke test of the dashboard,
  detail navigation, and theme metadata. Install Chromium once with
  `pnpm browser:install`.
- For UI work, use the [browser checklist](docs/dev-workflow.md#verify-in-a-browser)
  and record the device sizes, providers, and states exercised. Freeze the
  browser clock when comparing date-dependent output with a fixture.
- Keep local configuration in `.env` and use `.env.example` for documented
  variables. Generated builds belong in `dist/`, and browser captures stay
  outside the repository unless requested as release assets.
