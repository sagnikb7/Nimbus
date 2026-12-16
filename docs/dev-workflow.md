# Dev Workflow

Use the [README](../README.md#run-locally) for setup and commands. Current
maintenance work is listed in the [tracker](TRACKER.md).

## Code review

Run these from the repository root after `pnpm install`:

1. Use `pnpm review:diff --base HEAD` for uncommitted changes. Use the target
   branch as the base for a branch review. The brief prioritizes changed code.
   Review the findings even when the command exits with a nonzero status.
   Fallow needs permission to create a temporary Git snapshot for this comparison.
2. Use `pnpm review:code` for a whole-repository summary of unused code,
   duplication, and complexity. It can exit with findings for existing
   complexity hotspots. Use `pnpm exec fallow dead-code`,
   `pnpm exec fallow dupes`, or `pnpm exec fallow health --targets` for detail.
3. Confirm callers and entry points before removing flagged code. Use
   `pnpm exec fallow dead-code --trace path/to/file.js:exportName` for an
   unclear export. Keep framework entry points in `.fallowrc.json`. Prefer
   small fixes backed by tests over bulk auto-fixes or a repository-wide rewrite.
4. Run `pnpm check` for the test suite, production build, and browser smoke.
   For a specific change, use the relevant checks below. Native install still
   needs a check on the target device.

See the [Fallow CLI guide](https://fallow.tools/docs/quickstart/).

## Automated checks

The default Vitest suite covers the adapter
registry, converters, provider mappings, HTTP responses, client chart and
recommendation rules, and lunar calendar calculations. Provider fetches
are stubbed with `server/test/provider-fetch.js`. Express tests use ephemeral
local sockets, so a restricted sandbox may need permission to bind loopback.

Run `NIMBUS_LIVE_TESTS=1 pnpm test` for live vendor coverage. Open-Meteo is
keyless. WeatherAPI's live mapping test skips without a configured key.
If a dev port is occupied, inspect the listener before choosing another port.

## Responsive layout

- Use the shared page gutters in `client/App.css` for the dashboard, toolbar,
  and weather details. Gutters scale from 8px to 48px and account for device safe areas.
- Pin the dashboard header until the current weather card reaches it,
  then slide it out with the remaining scroll. Keep it visible during search
  and menu use, and keep it pinned for reduced motion. Size the shell to the
  dynamic viewport height and check that the final forecast row clears the safe area.
- Keep Saved cities beside the city name. Tap or click to switch cities and
  press and hold to reveal options on touch.
- Blend the header with the page background. Up to 36rem, extend the borderless
  hero beneath it with no gap; larger viewports retain a 6px gap above the card.
- Keep the header on one row. At 512px and below, keep geolocation inside search
  and group Share and Settings under the three-dot More actions button.
  Larger viewports keep an icon-only Refresh before Saved cities in the
  city-heading row; phones use the automatic refresh policy.
  Keep the input at least 16px in font size and let suggestions scroll independently.
  Check that the actions close on selection, Escape, and outside taps.
- Let metric tiles wrap in source order. Keep any necessary horizontal scrolling within
  the hourly charts, with the first and last items reachable.
- Below 960px, give Current weather and daylight the first viewport below
  the toolbar, with room for the bottom gutter and device safe area. Start the
  metric tiles after that overview. On short screens or with longer content,
  let the cards take their natural height and reach daylight by scrolling.
  From 960px, place metric tiles beside Current weather and daylight, with
  any alert above both columns. From 1360px, also pair hourly and daily
  forecasts. Keep grid tracks shrinkable so charts and optional tiles cannot
  widen the page.
- Use the shared detail layout for every metric. Anchor the reading icon to
  the card’s top-left padding beside the metric title in the first row. Put
  readings below that row. Each panel scrolls independently; keep previous,
  next, and close controls in the toolbar. At 960px and above,
  place the reading in a compact overview column and stack the other cards in
  one content column. Keep the overview sticky when viewport height allows.
  Show hourly trends as charts, with
  exact values in a disclosure. Keep the detail header outside the scroll area.
  The previous and next buttons follow dashboard order and wrap at the ends.
  Verify that unavailable readings are skipped and each new page starts at the top.
- Check at 320×568 and 390×844 for phones, 667×375 for short landscape, 768×1024
  and 1024×768 for iPad-sized viewports, and 1440×900, 1920×1080, and 2560×1440
  for desktops. Open every detail panel, reach its final section, and close it.
  Exercise search with the keyboard and check touch safe areas in Safari or on a device.

## Typography

Follow the [frontend design rules](frontend-design.md) for composition and
intentional mobile exceptions.

Use the shared `--type-*` scale in `client/App.css` for app text.

| Token | Default size | Role |
| --- | --- | --- |
| `xs` | 11px | Dates, chart ticks, tertiary metadata |
| `s` | 12px | Secondary labels, units, source information |
| `m` | 14px | Body descriptions, controls, supporting copy |
| `l` | 16px | Section headings and search input |
| `lg` | 18px | Values, condition text, panel titles |
| `xl` | 20px | Larger secondary readings |
| `2xl` | 24px | Mobile city name and prominent readings |
| `3xl` | 30px | Desktop city name |

Sizes use rem so browser text preferences scale them. Sora carries city names,
headings, and weather readings. Manrope carries explanatory text, labels,
controls, and date/time. Use weight and contrast to distinguish roles before
adding another size. Compact labels use normal casing and restrained tracking.

The current temperature, detail headline reading, and landing wordmark have
fluid display sizes. Proportional degree/unit marks, compass SVG coordinates,
and the fixed-resolution share poster have sizes tied to their artwork.
Keep these exceptions scoped to those elements.

Below the city, align the place left and abbreviated date/time right. Let
the row wrap at narrow widths or with long place names.

## Card borders and surfaces

- Use the card edge and fill tokens for weather cards and Settings groups.
  Card edges are separate from control outlines and chart or table dividers.
- Use a uniform, faint weather-tinted border for Current weather and neutral
  borders for detail reading cards.
  Use the shared soft-card corners on dashboard metrics and panels. On phones,
  the hero has no border or top corners, and the final forecast ends flat.
  Use squircle corners where supported and keep hover and keyboard focus
  visually distinct.
- Align the Current weather update time and provider with the other readings.
  Preserve normal casing and use secondary text contrast so the source can be read.
- In dark mode, let the surface fill define the card shape and keep the
  border low contrast. Keep warning text and tint legible with a muted edge.
- Keep subcards and calendar cells quiet. Use an inset fill for grouping and
  an accent outline for the selected date.
- Reserve colored outlines and tints on metric tiles for attention cues. Keep
  their visible value/metric rows and chevron consistent, put severity in the
  accessible name and detail page, and check edges in both light and dark.

## Menus, drawers, and panels

- Use inline controls and disclosures for actions that belong to an existing
  row or card. Keep pin and remove inside the Saved cities drawer.
- Use a small anchored disclosure for search suggestions or a few toolbar
  actions. Close it before opening a panel.
- Use a bottom drawer for a short list or a quick choice. Keep the header and
  close control visible, cap the height, and let the contents scroll. Account
  for the bottom safe area. The collapsed drawer takes up no dashboard space.
- Use the shared full-height dialog for weather details, Settings, and the
  Share preview. Keep one modal layer open at a time. When closing a
  drawer or panel, restore focus to the opener and keep the dashboard at its
  previous scroll position.
- Detail, Settings, and Share dialog headers slide upward with their content
  using the same eased scroll response as the dashboard header. Keep the
  content scrolling beneath the header and honor reduced motion.

### Detail typography and spacing

Detail pages use the dashboard’s Sora display and Manrope body roles and type
scale. Use `xl` for the metric title inside the hero (or Settings/Share toolbar
titles), `l` for section headings, `m` for body and
status copy, and `s` for supporting labels. The primary metric is the existing
fluid display exception (40–64 px for numbers; Moon phase names use `3xl`). Keep stat labels in normal case and reserve
smaller chart labels for axes and dense tables. Cards share the soft-card radius,
20–32 px inner spacing, and 16–24 px gaps. Limit wide content to 80rem and prose
to 65ch. Keep reading icons aligned with the card’s top inset.

## Motion

- The mobile hero extends beneath the header. Keep its moving toolbar free of
  backdrop filters, use a solid search fill, and skip the mobile dashboard
  entrance fade so the shared background does not flicker or leave blur bands.

- Use a short fade and small movement for the dashboard and detail content.
  Use the quicker timing for anchored menus and the panel timing for the
  bottom drawer. Keep panel headers and close controls stable.
- Animate a group once. Show metric tiles, forecast rows, and chart lines
  together so people can scan them immediately. The hero temperature may ease
  from the previous reading over 650 ms after a city switch or changed refresh.
  First load, unchanged values, and unit conversions show the actual reading
  immediately. Keep the accessible temperature at its actual value.
- Honor reduced motion across entrances, loading indicators, and controls.
  Keep the dashboard header pinned and use the static Current weather icon
  with that preference. Forecast icons stay static at every setting.

## Verify in a browser

For visual changes, start with the affected state at the reported viewport
and theme. Inspect the whole card or panel in the live browser for shared
alignment, spacing between related readings, and the dominance of accents
and borders. Follow up with the responsive and interaction checks below.

Use the production build for release checks and a fresh browser profile or
isolated context. Record which providers, browser, viewport, and input modes
were covered.

1. Load the empty state. Search a city with the keyboard, select a suggestion,
   then search a second city. Try a nonexistent place and verify the error.
2. Check the hourly scroller and last daily forecast row. Verify the three-hour
   header with a wet forecast and a dry forecast, including one with a late
   rain peak outside the window. Open Saved cities,
   switch locations, pin a city and reload, and test removal. Verify that the
   drawer opens from the bottom, a touch hold opens inline options, and Escape
   returns focus to the trigger.
3. Open Precip, AQI, and Wind. Scroll to the final section, expand its
   educational content, then dismiss the detail.
4. Change theme, units, and provider in Settings. Confirm that the source
   label and forecast length match the displayed provider.
5. At phone widths, verify the toolbar stays on one row, autocomplete and
   More actions fit the viewport and Share works from the menu. Verify automatic
   refresh freshness/focus rules and the desktop refresh icon before Saved cities.
6. Open Moon phases with each provider. Check that Next full moon stays the
   same for the same city and time, browse ahead a month, and select a marked
   phase day. Verify today and event dates follow the city's time zone.
7. Run [PWA verification](pwa.md#verify) for sharing, install, and offline behavior.

Install Chromium once with `pnpm browser:install`, then run `pnpm test:browser`
for the production-build smoke test. It uses a loopback server and fixture data
to verify the opening phone layout, desktop columns, detail dismissal and focus,
and manifest and theme colors. Use the checklist above for changed journeys
and device-specific behavior.

For additional browser checks, use the `playwright` devDependency.
Intercept `/api/providers` and `/api/weather` before loading the page when you
need deterministic conditions. Return the [neutral schema](../server/adapters/README.md),
including the same provider ID in the roster and weather response. Use
`current.condition.id` and `current.is_day` for mood, and supply an `alerts`
array for banner cases. For time-dependent checks, freeze the browser clock
before navigation and match the fixture's hourly timestamps to the city's
`location.timezone`. Use emulated geolocation with test coordinates when
exercising the location flow.

## README screenshots

With the local server running (`pnpm dev` or `pnpm start`), run
`pnpm screenshots:readme`. Set `NIMBUS_CAPTURE_URL` when it uses another origin.
The script builds production assets, fetches one real Open-Meteo response for
Kolkata, then replays it with a fixed city clock for all captures. It loads the
actual fonts, uses Dark mode/reduced motion, and replaces the mobile gallery
and desktop dashboard/Moon images under `docs/screenshots/`. Review those images
before committing. The gallery is browser-rendered from the unmodified captures.
