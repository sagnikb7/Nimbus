# Dev Workflow

How to run Nimbus and verify changes. (Task tracking lives in [`TRACKER.md`](TRACKER.md).)

## Run

```bash
pnpm dev          # client :5173 (proxies /api → Express :3033) + server together
pnpm dev:client   # Vite only
pnpm dev:server   # Express only (nodemon)
pnpm build        # production build → dist/
pnpm start        # serve dist/ from Express on one port
pnpm test         # Vitest (backend only) — watch: pnpm test:watch
```

Use pnpm and Node.js 22 or later. The default Vitest suite covers the adapter
registry, converters, provider mappings, HTTP responses, and lunar calendar calculations. Provider fetches
are stubbed with `server/test/provider-fetch.js`. Express tests use ephemeral
local sockets, so a restricted sandbox may need permission to bind loopback.

Run `NIMBUS_LIVE_TESTS=1 pnpm test` for live vendor coverage. Open-Meteo is
keyless. WeatherAPI's live mapping test skips without a configured key.
If a dev port is occupied, inspect the listener before choosing another port.

## Responsive layout

- Use the shared page gutters in `client/App.css` for the dashboard, toolbar, dock,
  and weather details. Gutters scale from 14px to 48px and account for device safe areas.
- Pin the dashboard header until the current weather card is halfway past it,
  then slide it out with the remaining scroll. Keep it visible during search
  and menu use, and keep it pinned for reduced motion. Keep the city dock in
  its own row and size the shell to the dynamic viewport height.
  Check that the last forecast row can scroll fully into view with the dock hint showing.
- Keep the header on one row. At 512px and below, keep geolocation inside search
  and group Refresh, Share, and Settings under the three-dot More actions button.
  Keep the input at least 16px in font size and let suggestions scroll independently.
  Check that the actions close on selection, Escape, and outside taps.
- Let metric tiles wrap in source order. Keep any necessary horizontal scrolling within
  the hourly charts or the dock track, with the first and last items reachable.
- Stack dashboard cards below 960px. From 960px, pair current conditions with daylight.
  From 1360px, also pair hourly and daily forecasts. Keep grid tracks shrinkable so
  charts and optional tiles cannot widen the page.
- Use the shared detail layout for every metric. Each panel scrolls
  independently, with the title and close control in a dedicated header row. At 960px and above,
  pair the reading with its interpretation. Show hourly trends as charts, with
  exact values in a disclosure. Keep the detail header outside the scroll area.
  The previous and next buttons follow dashboard order and wrap at the ends.
  Verify that unavailable readings are skipped and each new page starts at the top.
- Check at 320×568 and 390×844 for phones, 667×375 for short landscape, 768×1024
  and 1024×768 for iPad-sized viewports, and 1440×900, 1920×1080, and 2560×1440
  for desktops. Open every detail panel, reach its final section, and close it.
  Exercise search with the keyboard and check touch safe areas in Safari or on a device.

## Card borders and surfaces

- Use the card edge and fill tokens for weather cards and Settings groups.
  Card edges are separate from control outlines and chart or table dividers.
- Use a uniform neutral border for current weather and detail reading cards.
  Use the tighter tile radius for dashboard metrics and keep hover and
  keyboard focus visually distinct.
- In dark mode, let the surface fill define the card shape and keep the
  border low contrast. Keep warning text and tint legible with a muted edge.
- Keep subcards and calendar cells quiet. Use an inset fill for grouping and
  an accent outline for the selected date.
- Reserve colored outlines and tints on metric tiles for attention cues.
  Preserve their text labels and check the card edges in both light and dark.

## Verify in a browser

Use the production build for release checks and a fresh browser profile or
isolated context. Record which providers, browser, viewport, and input modes
were covered.

1. Load the empty state. Search a city with the keyboard, select a suggestion,
   then search a second city. Try a nonexistent place and verify the error.
2. Check the hourly scroller, last daily forecast row, and saved-city dock.
   Pin a test city and reload. Verify switching cities and touch long-press
   where the device supports it.
3. Open Precip, AQI, and Wind. Scroll to the final section, expand its
   educational content, then dismiss the detail.
4. Change theme, units, and provider in Settings. Confirm that the source
   label and forecast length match the displayed provider.
5. At phone widths, verify the toolbar stays on one row, autocomplete and
   More actions fit the viewport, and refresh and share work from the menu.
6. Open Moon phases with each provider. Check that Next full moon stays the
   same for the same city and time, browse ahead a month, and select a marked
   phase day. Verify today and event dates follow the city's time zone.
7. Run [PWA verification](pwa.md#verify) separately for install and offline.

For screenshots or repeatable interaction checks, use the `playwright`
devDependency and install Chromium with `pnpm exec playwright install chromium`.
Intercept `**/api/weather?*` before loading the page when you need deterministic
conditions. Use neutral fields `current.condition.id` and `current.is_day`
to drive mood, and supply an `alerts` array for banner cases. Use emulated
geolocation with test coordinates when exercising the location flow.
