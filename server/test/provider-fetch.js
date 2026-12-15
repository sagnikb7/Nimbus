import { vi } from 'vitest';

const time = '2026-01-10T10:00';
const location = { name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276 };
const current = {
  time, temperature_2m: 10, apparent_temperature: 8, relative_humidity_2m: 70,
  dew_point_2m: 4, is_day: 1, weather_code: 61, wind_speed_10m: 12, wind_direction_10m: 90,
  wind_gusts_10m: 18, precipitation: 0.5, surface_pressure: 1010, visibility: 10000,
  uv_index: 1, cloud_cover: 75,
};
const dates = Array.from({ length: 7 }, (_, index) => `2026-01-${10 + index}`);
const eachDay = (value) => dates.map(() => value);
const forecast = {
  latitude: location.latitude, longitude: location.longitude, timezone: 'Europe/London',
  current,
  hourly: {
    time: dates.map((date) => `${date}T10:00`), temperature_2m: eachDay(10),
    relative_humidity_2m: eachDay(70), cloud_cover: eachDay(75), surface_pressure: eachDay(1010),
    visibility: eachDay(10000), uv_index: eachDay(1), dew_point_2m: eachDay(4), weather_code: eachDay(61), is_day: eachDay(1), wind_speed_10m: eachDay(12),
    wind_direction_10m: eachDay(90), wind_gusts_10m: eachDay(18),
    precipitation: eachDay(0.5), precipitation_probability: eachDay(72), snowfall: eachDay(0),
  },
  daily: {
    time: dates, temperature_2m_max: eachDay(12), temperature_2m_min: eachDay(4),
    weather_code: eachDay(61), precipitation_probability_max: eachDay(72), snowfall_sum: eachDay(0),
    wind_speed_10m_max: eachDay(12), uv_index_max: eachDay(2),
    sunrise: dates.map((date) => `${date}T08:00`),
    sunset: dates.map((date) => `${date}T16:00`),
  },
};

const vendorCondition = { code: 1183, text: 'Light rain', icon: '//cdn.weatherapi.com/rain.png' };
const vendorCurrent = {
  temp_c: 10, temp_f: 50, feelslike_c: 8, feelslike_f: 46, condition: vendorCondition,
  dewpoint_c: 4, dewpoint_f: 39, is_day: 1, wind_kph: 12, wind_dir: 'E', wind_degree: 90,
  gust_kph: 18, humidity: 70, uv: 1, precip_mm: 0.5, vis_km: 10, pressure_mb: 1010, cloud: 75,
  air_quality: { pm2_5: 12, 'us-epa-index': 2 },
};
const vendorForecast = {
  location: {
    name: 'London', region: 'England', country: 'United Kingdom',
    lat: location.latitude, lon: location.longitude, localtime: time.replace('T', ' '), tz_id: 'Europe/London',
  },
  current: vendorCurrent,
  forecast: {
    forecastday: dates.slice(0, 3).map((date) => ({
      date,
      day: { maxtemp_c: 12, maxtemp_f: 54, mintemp_c: 4, mintemp_f: 39, condition: vendorCondition },
      astro: { sunrise: '8:00 AM', sunset: '4:00 PM', moon_phase: 'Full Moon', moon_illumination: '100' },
      hour: [{ ...vendorCurrent, time: `${date} 10:00`, chance_of_rain: 72, snow_cm: 0 }],
    })),
  },
  alerts: { alert: [{ event: 'Rain warning', desc: 'Heavy rain expected' }] },
};

export const liveProviders = process.env.NIMBUS_LIVE_TESTS === '1';

export function stubProviderFetch({ airUnavailable = false, reverseUnavailable = false, visibility = current.visibility } = {}) {
  const mock = vi.fn(async (input) => {
    const url = new URL(input);
    switch (url.hostname) {
      case 'geocoding-api.open-meteo.com':
        return Response.json({ results: url.searchParams.get('name') === 'London' ? [location] : [] });
      case 'api.open-meteo.com':
        return Response.json({ ...forecast, current: { ...current, visibility } });
      case 'air-quality-api.open-meteo.com':
        return airUnavailable
          ? Response.json({ reason: 'Unavailable' }, { status: 503 })
          : Response.json({ current: { pm2_5: 12, pm10: 20, us_aqi: 55 } });
      case 'api.bigdatacloud.net':
        return reverseUnavailable
          ? Response.json({}, { status: 503 })
          : Response.json({ city: 'London', principalSubdivision: 'England', countryName: 'United Kingdom' });
      case 'api.weatherapi.com':
        return Response.json(vendorForecast);
      default:
        throw new Error(`Unexpected provider host: ${url.hostname}`);
    }
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}
