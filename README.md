# Nimbus

Nimbus is an installable weather app with current conditions, a three-hour
outlook, daily forecasts, and recommended times to walk, run, or commute.
Explore up to ten detail views, including precipitation, air quality, and a Moon
phase calendar. Switch between saved cities and share portrait weather cards
with links that open the city's forecast.

[Open Nimbus](https://nimbus-weather-2026.netlify.app/)

## Stack and design

React 19 and Vite build the PWA. Express serves local and self-hosted builds;
Netlify serves the same build with serverless API wrappers. Both hosts use the
shared weather handler and provider adapters. Vitest covers client rules,
provider mappings, and HTTP behavior. The interface uses **Sora** for headings
and weather readings and **Manrope** for body text and controls, loaded from
Google Fonts with system font fallbacks.

Forecast calculations and provider differences are documented in the
[provider guide](docs/weatherapi.md), including the three-hour rain summary.
The [outdoor recommendation guide](docs/outdoor-window.md) explains its ranking.
Layout and motion rules are in the [development workflow](docs/dev-workflow.md).

## Run locally

Use Node.js 22 or later and pnpm.

```sh
pnpm install
pnpm dev
```

Open [localhost:5173](http://localhost:5173/). Vite proxies `/api` to Express
on port 3033. Open-Meteo works without a key. To enable WeatherAPI.com, add a
`WEATHERAPI_KEY` to a local `.env` using [`.env.example`](.env.example) as a reference.
The server also accepts the legacy `WEATHER_API_KEY`.

| Command | Purpose |
| --- | --- |
| `pnpm dev:client` | Run Vite only |
| `pnpm dev:server` | Run Express with restart on changes |
| `pnpm build` | Build the web app and service worker to `dist/` |
| `pnpm start` | Serve the built app with Express, on `PORT` or 3033 |
| `pnpm test` | Run client unit tests and API tests with stubbed providers |
| `NIMBUS_LIVE_TESTS=1 pnpm test` | Check live providers. WeatherAPI requires a key. |

Netlify builds the same `dist/` output and routes API requests to serverless
functions. See [deployment and PWA details](docs/pwa.md).
For WhatsApp Status or a custom share domain, see [Share weather](docs/pwa.md#share-weather).

## Contributing

Start with [AGENTS.md](AGENTS.md) for the component map and behavioral
contracts. Use the [development workflow](docs/dev-workflow.md) for fixture
setup and browser verification. The [docs index](docs/README.md) links to
provider, UI, and PWA references.

## API

- `GET /api/weather?city=London&provider=open-meteo` accepts a city name or
  `lat,lon`. The provider defaults to `open-meteo`.
- `GET /api/providers` lists supported providers, availability, and public capabilities.
- Weather responses use the [neutral adapter schema](server/adapters/README.md).
  Errors return JSON with an `error` field.

License ISC.
