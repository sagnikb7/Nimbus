# Nimbus tracker

For implementation context, use the [docs index](README.md).

## Open

- Add a top-level React error fallback and release-level browser checks for
  native install and offline behavior.
- Limit traffic to the public weather endpoint and add structured error
  reporting. See the [production review](production-review.md).
- Improve keyboard focus management in detail, Settings, and touch dock
  overlays. Make touch dock actions discoverable without long-press.
- Consider provider-specific cache slots so switching back can reuse fresh
  results. Current cache reads already check the provider stamp.
- Weather ideas include hourly cloud cover, daily forecast drill-down,
  pressure trend, visibility detail, natural-language summaries,
  activity hints, day-over-day history, and marine conditions.
- Other ideas include city comparison, optional location on first visit,
  daily notifications, and radar. Verify vendor coverage before committing
  to paid or quota-dependent features.

## Landed in the workspace on 2026-12-15

- Added a dashboard outdoor window for walking, running, and commuting. See [Best time to go out](outdoor-window.md).
- Added UV, cloud cover, pressure, visibility, and humidity details. Shared detail headers stay visible, while the dashboard header scrolls away with the cards. Added metric icons and selective attention cues for UV, wind, rain, and visibility.
- Dew point detail with a comfort scale, humidity context, and hourly values from both providers.
- Moon phases for both providers, with upcoming major events and a forward calendar in the city time zone.
- Fluid dashboard and detail layouts, a wrapping metrics grid, and a dedicated
  city dock row. Phone search and the More actions menu share one row.
- Shared weather validation and error handling across Express and Netlify.
  Upstream fetches have a deadline. Backend fixture tests run by default and
  live provider checks are opt-in.
- Contributor entry point and consolidated Markdown documentation.

## Earlier milestones

- **July 2026** — Provider selection, seven-day Open-Meteo and three-day
  WeatherAPI forecasts, per-provider capability display, PWA Settings install,
  weather particles, hourly chart redesign, and Precip/AQI/Wind details.
- **June 2026** — Browser-direct autocomplete, location identity, saved cities
  and cache, sunrise/sunset, and shareable weather cards.
