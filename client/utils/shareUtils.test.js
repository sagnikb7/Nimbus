import { describe, expect, it } from 'vitest';
import { buildCityShareUrl, getSharedCityQuery } from './shareUtils';

describe('city share links', () => {
  const kolkata = { lat: 22.57264, lon: 88.36389 };

  it('uses the public domain on localhost and rounds coordinates', () => {
    const url = buildCityShareUrl(kolkata, { origin: 'http://localhost:5173' });
    expect(url.href).toBe('https://nimbus-weather-2026.netlify.app/?lat=22.57&lon=88.36');
    expect(getSharedCityQuery(url.search)).toBe('22.57,88.36');
  });

  it('uses the configured domain before a deployed origin', () => {
    expect(buildCityShareUrl(kolkata, { configured: 'https://weather.example', origin: 'https://current.example' }).origin).toBe('https://weather.example');
    expect(buildCityShareUrl(kolkata, { origin: 'https://current.example' }).origin).toBe('https://current.example');
  });

  it('keeps signed and zero coordinates', () => {
    expect(getSharedCityQuery('?lat=0&lon=-78.48')).toBe('0,-78.48');
    expect(getSharedCityQuery('?lat=-90&lon=180')).toBe('-90,180');
  });

  it('rejects incomplete or invalid coordinates', () => {
    for (const query of ['?lon=88.36', '?lat=&lon=0', '?lat=0x1&lon=0', '?lat=91&lon=0', '?lat=0&lon=-181', '?lat=1&lat=2&lon=0']) {
      expect(getSharedCityQuery(query)).toBeNull();
    }
    expect(buildCityShareUrl({ lat: null, lon: 0 })).toBeNull();
  });
});
