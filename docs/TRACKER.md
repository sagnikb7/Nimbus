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
