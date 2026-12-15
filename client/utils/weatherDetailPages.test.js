import { expect, it } from 'vitest';
import { getWeatherDetailNeighbors, getWeatherDetailPages } from './weatherDetailPages';

it('uses dashboard order and keeps valid zero readings', () => {
  const { pages } = getWeatherDetailPages({
    air_quality: { epa_index: 3 },
    dewpoint: { c: 0, f: 32 },
    humidity: 52,
    uv: 0,
    cloud_cover: 0,
    visibility_km: 10,
    pressure_mb: 1012,
  }, 'c');

  expect(pages.map(({ id }) => id)).toEqual([
    'precip', 'aqi', 'wind', 'moon', 'humidity', 'dewpoint', 'uv', 'cloud_cover', 'visibility_km', 'pressure_mb',
  ]);
});

it('skips unavailable readings in both directions and wraps at the ends', () => {
  const { pages } = getWeatherDetailPages({ humidity: 65, uv: 0, pressure_mb: null, air_quality: {} }, 'f');

  expect(getWeatherDetailNeighbors(pages, 'precip')).toMatchObject({
    previous: { id: 'uv' }, next: { id: 'wind' },
  });
  expect(getWeatherDetailNeighbors(pages, 'uv')).toMatchObject({
    previous: { id: 'humidity' }, next: { id: 'precip' },
  });
  expect(getWeatherDetailNeighbors(pages, 'aqi')).toEqual({});
});
