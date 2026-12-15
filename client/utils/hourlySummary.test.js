import { describe, expect, it } from 'vitest';
import { getHourlySummary } from './hourlySummary';

const now = '2026-12-15 19:30';
const hour = (h, c, chance, extra = {}) => ({
  time: `2026-12-15 ${h}:00`, temp: { c, f: c * 1.8 + 32 }, chance_of_rain: chance, ...extra,
});

describe('hourly summary', () => {
  it('uses near-term rain chance and ignores higher probabilities later', () => {
    const hours = [hour(19, 8, 62), hour(20, 8, 45), hour(21, 8, 33), hour(22, 7, 0), hour(23, 8, 95)];
    expect(getHourlySummary(hours, now, 'c', 'weatherapi')).toBe('Up to 62% rain chance');
  });

  it('uses the Open-Meteo hour-ending probability and handles a window across midnight', () => {
    const hours = [
      hour(21, 8, 100), hour(22, 8, 42), hour(23, 8, 33),
      { time: '2026-12-16 00:00', chance_of_rain: 10 },
      { time: '2026-12-16 01:00', chance_of_rain: 45 },
      { time: '2026-12-16 02:00', chance_of_rain: 100 },
    ];
    expect(getHourlySummary(hours, '2026-12-15T21:45', 'c', 'open-meteo')).toBe('Up to 45% rain chance');
  });

  it('shows the local range in the selected unit when there is no rain chance', () => {
    const hours = [hour(19, 8, 0), hour(20, 7, 0), hour(21, 7, 0), hour(22, 7, 0), hour(23, 18, 0)];
    expect(getHourlySummary(hours, now, 'c', 'weatherapi')).toBe('7–8°C');
    expect(getHourlySummary(hours, now, 'f', 'weatherapi')).toBe('45–46°F');
  });

  it('shows a single flat temperature, and avoids labeling a gap as dry', () => {
    expect(getHourlySummary([hour(19, 8.2, null), hour(20, 8.4, null)], now, 'c', 'weatherapi')).toBe('8°C');
    expect(getHourlySummary([hour(23, 8, 20)], now, 'c', 'weatherapi')).toBeNull();
  });

  it('labels a snowfall forecast in the summary', () => {
    expect(getHourlySummary([hour(19, -2, 0, { chance_of_snow: 55 })], now, 'c', 'weatherapi')).toBe('Up to 55% snow chance');
    expect(getHourlySummary([hour(20, -2, 55, { snow_cm: 1 })], now, 'c', 'open-meteo')).toBe('Up to 55% rain or snow chance');
  });
});
