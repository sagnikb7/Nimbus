# Nimbus tracker

For implementation context, use the [docs index](README.md).

## Open

- Add a top-level React error fallback and release-level browser checks for
  native install and offline behavior.
- Limit traffic to the public weather endpoint and add structured error
  reporting. See the [production review](production-review.md).
- Consider provider-specific cache slots so switching back can reuse fresh
  results. Current cache reads already check the provider stamp.
- Weather ideas include daily forecast drill-down, natural-language
  summaries, day-over-day history, and marine conditions.
- Moon follow-ups: let a selected calendar day show its local rise/set times;
  explore a stargazing window that combines Moon altitude, phase, cloud cover,
  and provider forecast length. Label it as an estimate, not guaranteed visibility.
- Other ideas include city comparison, optional location on first visit,
  daily notifications, and radar. Verify vendor coverage before committing
  to paid or quota-dependent features.

## Shipped in December 2026

- Restored the last active saved city after a reload or mobile pull to refresh.

- Matched the outdoor recommendation time range to the daylight time size.

- Moved the weather icon and condition into a full-width row beneath the
  temperature and comparisons. Kept “Feels like” below High and Low and
  aligned “Feels like” with the main temperature’s text baseline. Adjusted the
  phone condition inset to line up visually with the temperature digits.

- Kept the dashboard and drawer labels in sync when a provider returns a
  neighborhood name for an existing saved city.

- Matched the shared Details, Settings, and Share dialog toolbar to the
  dashboard's eased scroll-linked hide behavior, with content passing beneath
  it and reduced-motion support.
- Softened Light theme card edges and strengthened the Current weather hero's
  weather wash and cool counter-tint so the pale surface keeps visible color.
- Kept long region names from pushing the Current weather date and local time
  onto a second line on phones by showing the country alone for long labels.
  Constrained the narrow hero grid and disabled outer horizontal scrolling so
  the dashboard stays aligned and its weather context remains visible.
- Set new client defaults to Dark appearance and WeatherAPI, retaining saved
  choices and the Open-Meteo fallback when WeatherAPI is unavailable.

- Refreshed the v1.8.0 README mobile gallery and desktop dashboard/Moon captures,
  with a repeatable `pnpm screenshots:readme` workflow using actual app rendering.

- Promoted the plain condition row to 18px with a 32px icon and 20px separation
  from comparisons after frontend review, with wrapping for long conditions.

- Replaced desktop detail row-pairing with a compact overview and continuous
  content column, eliminating gaps from unequal card heights. Bounded the Moon
  diagram and phase typography. Removed the decorative condition pill fill.

- v1.8.0 includes the shared frontend system, detail hero headings,
  foreground refresh policy, and umbrella rain-probability chips. Validation:
  101 unit/API tests, production build, and browser smoke passed. Browser
  coverage includes all ten details, Settings/Share, 320–1440px widths,
  Light/Dark, reduced motion, long condition text, EPA-only data, refresh
  cooldown/recovery, and the scrolled desktop Moon layout. Native install
  and Safari behavior still need device-specific verification.

- Moved all metric page titles into the first row of their reading cards beside
  the icon, with readings below. Kept the navigation/close toolbar and accessible
  dialog names; Settings and Share keep their toolbar titles.

- Standardized metric tiles to two text rows and a separate chevron after a
  UI/UX review. Kept severity in accessible names/details and changed EPA-only
  AQI to an explicitly labeled category number. Long readings use the compact
  type token so rows and chevrons remain aligned.

- Added foreground-only automatic refresh around the existing 15-minute cache,
  with cooldown, retry backoff, Retry-After, in-flight deduplication, and stale
  response guards. Phones hide manual refresh; larger screens keep a right-aligned
  44px icon before Saved cities in the city-heading row. See [refresh policy](weatherapi.md#freshness-and-refresh).
- Simplified Settings headings and moved Data provider inside its card. Matched
  the Saved cities close button to the circular dialog controls.

- Removed passive hourly hover highlights and hover-only forecast tooltips.
  Kept Now/Today markers and keyboard-scrollable chart regions; precipitation
  exact values use an explicit Hourly readings disclosure. Recorded the rule
  that action-like hover feedback belongs to actionable controls.

- Applied the shared soft-card curves and spacing to Settings groups and Share
  controls/preview, aligned their type roles, and retained 44px actions. Kept
  the exported weather poster’s fixed geometry.

- Recorded the current [frontend design rules](frontend-design.md) and linked
  them from AGENTS.md and the docs index so future work reuses the agreed system.

- Matched detail pages to the dashboard type roles and soft-card corners,
  enlarged the primary metric, and standardized card padding, body leading,
  supporting labels, education sections, and wide-screen content measure.

- Removed stacked search/header blur and the mobile dashboard entrance fade
  to avoid scroll ghosting where the hero extends beneath the moving toolbar.

- Broadened the hero’s static weather-color wash and added a faint cool
  counter-tint, with lighter strengths in Light mode. Other panels keep their
  existing surfaces.

- Added a 650 ms hero temperature S-curve transition between readings, with immediate
  first load, unit conversions, and reduced-motion updates. Accessible text
  always exposes the actual temperature. Moved freshness above the activity
  divider. Compacted Saved cities horizontally
  while retaining its 44 px touch height.

- Made Current weather an edge-to-edge opening section on phones, with no
  border or top corners and a background extending beneath the toolbar.
  Tablet and desktop retain the hero card. Shortened the dashboard Moon label;
  the phase name remains in Moon details. The mobile forecast spans the page
  width and finishes with flat bottom corners and no outer bottom gap.

- Arranged the hero reading in two columns: temperature and a condition
  capsule with a weather icon above compact arrow-led High/Low and labeled Feels like.
  Gave the reading row more room, tightened the surrounding vertical gaps,
  and added breathing room before the right-aligned supporting readings.

- Compacted the activity picker into a capsule with a sliding selection that
  respects reduced motion, blended the toolbar, and tightened its hero gap.

- Consolidated UI typography into eight sizes, reduced secondary text variation,
  and aligned place and abbreviated date/time in the hero. See
  [Typography](dev-workflow.md#typography).

- Grouped temperature and condition text in Current weather and gave the card
  softer corners, a subtle uniform weather-tinted border, and a faint halo.
  Grouped High, Low, and Feels like in one strip with distinct icons.
  Humidity and Wind use their own dashboard tiles, which now share softer
  corners scaled to the grid. Increased the resting metric squircle curve so
  the soft silhouette is visible before hover or focus. Daylight, Hourly, and
  the daily forecast now share the same soft-card corner treatment.
  Checked Light and Dark modes at
  phone, iPad, and desktop sizes, including a long condition and a signed
  three-digit temperature at 320 px. See [visual behavior](dynamic-weather.md).

- Matched first-run controls to the Nimbus brand. Improved secondary text,
  chart marks, and status colors across both themes and all five weather moods.
  Checked 119 rendered color pairs at 390×844 and 1440×900. See the
  [accent rules](dynamic-weather.md).

- Added repeatable [Fallow code reviews](dev-workflow.md#code-review), removed
  dead styles, and consolidated detail disclosures and chart tooltips. Fixed
  stale autocomplete, legacy city pin migration, and metre-scale Open-Meteo
  visibility. Added a reusable [production browser smoke test](dev-workflow.md#verify-in-a-browser).

- Matched the installed app’s system-bar and splash color metadata to the
  Nimbus background. See [PWA verification](pwa.md#verify).
- Kept the daylight strip compact on desktop and used the same sunrise fallback
  for the countdown and time label when tomorrow’s sunrise is unavailable.
- Filled the opening viewport with the stacked weather overview and aligned
  every metric detail icon to the reading card’s top-left inset. Verified all
  ten details in Chromium with Open-Meteo and WeatherAPI fixtures at 320×568,
  360×740, 390×844, 412×840, 667×375, 768×1024, 1024×768, 1440×900,
  1920×1080, and 2560×1440. Covered touch emulation, keyboard dismissal, alerts,
  long place names, missing daylight, and reduced motion. See the
  [responsive rules](dev-workflow.md#responsive-layout).
- Tightened phone gutters, aligned the location spinner, moved header dismissal to
  the current card's arrival, softened source text, and reconciled low rain chances
  between the hourly overview and precipitation details.
- Moved desktop metric tiles beside Current weather and compacted daylight beneath it.
- Adopted Sora and Manrope for display and body text; documented the stack and
  forecast rule entry points in the README.
- Reorganized the README around features, local setup, architecture, and docs,
  with stack and license badges.
- Added framed mobile previews of dashboard, precipitation details, and Settings
  from Chromium at 390×844 with Open-Meteo in dark mode, plus a root ISC license.
- Added the [three-hour hourly summary](weatherapi.md#hourly-dashboard-summary)
  and the walk, run, and commute [outlook](outdoor-window.md).
- Released Nimbus 1.7.0 with a Settings refresh, portrait weather exports,
  and [links that open the shared city](pwa.md#share-weather).
- Added UV, cloud cover, pressure, visibility, and humidity details, and
  consolidated metric navigation and selective attention cues.
- Dew point detail with a comfort scale, humidity context, and hourly values from both providers.
- Moon phases for both providers, with upcoming major events and a forward calendar in the city time zone.
- Moon detail now includes the next local rise/set and above-horizon state for
  both providers via Astronomy Engine. See [the Moon data notes](weatherapi.md#moonrise-and-moonset).
- Ordered upcoming Moon phases by date and added local-day countdown labels.
- Added a schematic Moon horizon arc and a compass beside the prevailing wind
  direction, with the direction label retained for clarity.
- Added a visibility distance guide and metre display for very short sightlines.
- Added a saved-city drawer beside the city name, a larger Current weather
  icon, and shared panel and motion patterns. Phone search and More actions
  share one row.
- Shared weather validation and upstream timeouts across Express and Netlify.

## Earlier milestones

- **July 2026** — Provider selection, seven-day Open-Meteo and three-day
  WeatherAPI forecasts, per-provider capability display, PWA Settings install,
  weather particles, hourly chart redesign, and Precip/AQI/Wind details.
- **June 2026** — Browser-direct autocomplete, location identity, saved cities
  and cache, sunrise/sunset, and shareable weather cards.
