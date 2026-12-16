# Nimbus

**Weather, beautifully.** Nimbus is an installable weather app for checking
conditions, planning time outdoors, and exploring the forecast for any city.

[![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-5fa04e?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue)](LICENSE)

**[Open the app](https://nimbus-weather-2026.netlify.app/)**

## Preview

![Nimbus dashboard, precipitation details, and settings shown in mobile frames](docs/screenshots/mobile-preview.png)

Captured for v1.8.0 at 390 × 844 in dark mode using Open-Meteo. View the
[dashboard](docs/screenshots/mobile-dashboard.png),
[precipitation details](docs/screenshots/mobile-precipitation.png), or
[settings](docs/screenshots/mobile-settings.png) at full size.

<details>
<summary>Desktop dashboard and Moon details (1440 × 900)</summary>

![Nimbus desktop dashboard](docs/screenshots/desktop-dashboard.png)

![Moon details with a compact overview and continuous content column](docs/screenshots/desktop-moon.png)

</details>

## What it does

- Shows current conditions, a three-hour outlook, hourly trends, and daily forecasts.
- Recommends times to walk, run, or commute based on forecast conditions.
- Opens detail views for rain, wind, air quality, Moon phases, and other readings.
- Saves up to five cities and shares portrait weather cards with links to their forecasts.
- Works as a PWA with install and offline support.

## Ambient weather effects

Nimbus uses the selected city’s weather and local day/night state to change
its accents, current-weather icon, and background effects. Clear nights show
twinkling stars. Clear days and cloudy skies use a still backdrop. Rain brings
falling streaks, snow adds drifting flakes, and thunderstorms add a soft
lightning glow. Wind and precipitation intensity shape how the particles move.

With **Reduce Motion** enabled, Nimbus hides background particles and uses a
static current-weather icon. See [Dynamic weather](docs/dynamic-weather.md) and
[Weather particles](docs/particles.md) for the full rules.

## Run locally

Requires **Node.js 22 or later** and **pnpm**.

```sh
pnpm install
pnpm dev
```

Open [localhost:5187](http://localhost:5187/). Vite proxies `/api` requests
to Express on port 3033. Open-Meteo works without a key. To enable
WeatherAPI.com, copy [`.env.example`](.env.example) to `.env` and set
`WEATHERAPI_KEY` there. The key stays on the server.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Run the client and API server |
| `pnpm test` | Run client and stubbed API tests |
| `pnpm build` | Build the app and service worker into `dist/` |
| `pnpm start` | Serve the built app with Express |
| `NIMBUS_LIVE_TESTS=1 pnpm test` | Check live provider behavior; WeatherAPI needs a key |

## How it works

React 19 and Vite power the client. Express serves local and self-hosted
deployments; Netlify serves the same build through serverless API wrappers.
Both hosts use the shared weather handler and provider adapters, so the UI
receives one neutral response shape. Vitest covers client rules, provider
mappings, and HTTP behavior.

Moon phase, rise, and set calculations use **Astronomy Engine** so Moon details
work with either weather provider; see the [Moon data notes](docs/weatherapi.md#moonrise-and-moonset).
The interface uses **Sora** for display text and **Manrope** for body text.
See the [typography decision](docs/DECISIONS.md#2026-12-15--typography).

| Topic | Guide |
| --- | --- |
| Provider fields and three-hour summary | [Weather providers](docs/weatherapi.md) |
| Walk, run, and commute ranking | [Outdoor recommendations](docs/outdoor-window.md) |
| Layout, motion, and browser checks | [Development workflow](docs/dev-workflow.md) |
| Install, offline, deployment, and sharing | [PWA guide](docs/pwa.md) |
| API response contract | [Neutral schema](server/adapters/README.md) |

## API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/weather?city=London&provider=open-meteo` | Weather by city or `lat,lon`; defaults to Open-Meteo |
| `GET /api/providers` | Available providers and public capabilities |

Errors return JSON with an `error` field. Provider credentials and raw vendor
responses stay behind the adapters.

## Contributing

Start with [AGENTS.md](AGENTS.md) for the component map and project contracts.
The [docs index](docs/README.md) links to the rest of the guides.

Licensed under the [ISC License](LICENSE). Copyright © 2026 Sagnik Betal.
