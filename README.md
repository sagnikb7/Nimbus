# Nimbus

Nimbus is a weather PWA with current conditions, hourly and daily forecasts,
daylight, and detailed views for precipitation, air quality, wind, and Moon phases. It
supports saved cities, shareable weather cards, and light, dark, and system
themes.

## Run locally

Use Node.js 22 or later and pnpm.

```sh
pnpm install
pnpm dev
```

Open [localhost:5173](http://localhost:5173/). Vite proxies `/api` to Express
on port 3033. Open-Meteo works without a key. To enable WeatherAPI.com, add a
`WEATHERAPI_KEY` to a local `.env` using `.env.example` as a reference.
The server also accepts the legacy `WEATHER_API_KEY`.

| Command | Purpose |
| --- | --- |
| `pnpm dev:client` | Run Vite only |
| `pnpm dev:server` | Run Express with restart on changes |
| `pnpm build` | Build the web app and service worker to `dist/` |
| `pnpm start` | Serve the built app with Express, on `PORT` or 3033 |
| `pnpm test` | Run the unit and API suites with stubbed provider responses |
| `NIMBUS_LIVE_TESTS=1 pnpm test` | Check live providers. WeatherAPI requires a key. |

Netlify builds the same `dist/` output and routes API requests to serverless
functions. See [deployment and PWA details](docs/pwa.md).

## API

- `GET /api/weather?city=London&provider=open-meteo` accepts a city name or
  `lat,lon`. The provider defaults to `open-meteo`.
- `GET /api/providers` lists configured providers and public capabilities.
- Weather responses use the [neutral adapter schema](server/adapters/README.md).
  Errors return JSON with an `error` field.

Start with [AGENTS.md](AGENTS.md) for contributor and agent instructions, or the
[docs index](docs/README.md) for design, validation, and maintenance guides.

License ISC.
