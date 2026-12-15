import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { fetchWeather } from './weatherapi.js';
import { isAvailable, resolveKey } from './index.js';

import { liveProviders, stubProviderFetch } from '../test/provider-fetch.js';

beforeEach(() => {
  if (!liveProviders) stubProviderFetch();
});
afterEach(() => vi.unstubAllGlobals());

describe('weatherapi adapter (offline guard)', () => {
  it('rejects when the API key is missing', async () => {
    await expect(fetchWeather('London', {})).rejects.toThrow(/key/i);
  });
});

describe.skipIf(liveProviders && !isAvailable('weatherapi'))('WeatherAPI adapter', () => {
  it('maps forecast.json into the neutral schema', async () => {
    const apiKey = liveProviders ? resolveKey('weatherapi') : 'fixture-key';
    const d = await fetchWeather('London', { apiKey });

    if (!liveProviders) {
      expect(d.current.moon_illumination).toBe(100);
      expect(d.alerts[0].description).toBe('Heavy rain expected');
    }
    expect(typeof d.location.timezone).toBe('string');
    expect(typeof d.current.temp.c).toBe('number');
    expect(typeof d.current.temp.f).toBe('number');
    expect(typeof d.current.condition.id).toBe('number');
    expect(d.current.condition.icon_url).toMatch(/^https:/);
    expect(typeof d.current.dewpoint.c).toBe('number');
    expect(typeof d.current.wind.dir).toBe('string');
    expect(Array.isArray(d.alerts)).toBe(true);
    expect(d.daily.length).toBe(3);
    expect(d.daily[0].hour.length).toBeGreaterThan(0);
    expect(typeof d.daily[0].hour[0].chance_of_rain).toBe('number');
    expect(d.daily[0].hour[0]).toEqual(expect.objectContaining({
      humidity: expect.any(Number), cloud_cover: expect.any(Number), pressure_mb: expect.any(Number),
      visibility_km: expect.any(Number), uv: expect.any(Number),
    }));
    expect(typeof d.daily[0].hour[0].dewpoint.f).toBe('number');
    expect(typeof d.daily[0].hour[0].precip_mm).toBe('number');
    expect(typeof d.daily[0].hour[0].snow_cm).toBe('number');

    if (d.current.air_quality) {
      expect(d.current.air_quality.epa_index).toBeGreaterThanOrEqual(1);
      expect(d.current.air_quality.epa_index).toBeLessThanOrEqual(6);
    }
  });
});
