import { describe, expect, it } from 'vitest';
import { formatOutdoorWindow, getOutdoorConditions, getOutdoorWindow } from './outdoorWindow';

const now = new Date('2026-12-15T06:30:00Z');
const hour = (h, changes = {}) => ({
  time: `2026-12-15 ${String(h).padStart(2, '0')}:00`,
  temp: { c: 18 }, chance_of_rain: 5, precip_mm: 0, is_day: 1,
  uv: 1, wind: { speed_kph: 10, gust_kph: 14 }, condition: { id: 1000 },
  ...changes,
});
const forecast = (hours, changes = {}) => ({
  provider: 'weatherapi', location: { timezone: 'UTC' }, daily: [{ hour: hours }], ...changes,
});

describe('outdoor forecast windows', () => {
  it('finds consecutive walk hours after the current local time and explains the ranking', () => {
    const result = getOutdoorWindow(forecast([
      hour(6), hour(7, { chance_of_rain: 74, precip_mm: 1 }), hour(8), hour(9), hour(10, { uv: 7 }),
    ]), 'walk', now);
    expect(result.kind).toBe('window');
    expect(formatOutdoorWindow(result)).toBe('8–10 AM');
    expect(getOutdoorConditions(result.slots)).toEqual([
      { kind: 'precip', text: 'Rain 5% hourly' }, { kind: 'wind', text: 'Wind 10 km/h' },
    ]);
  });

  it('prefers a cooler hour for a run and an earlier dry hour for a commute', () => {
    const weather = forecast([hour(7, { temp: { c: 28 } }), hour(8), hour(9)]);
    expect(formatOutdoorWindow(getOutdoorWindow(weather, 'commute', now))).toBe('7–8 AM');
    expect(formatOutdoorWindow(getOutdoorWindow(weather, 'run', now))).toBe('8–9 AM');
  });

  it('uses Open-Meteo rain and UV from the row at the end of each window', () => {
    const weather = forecast([
      hour(7, { chance_of_rain: 90 }), hour(8), hour(9), hour(10, { uv: 8 }),
    ], { provider: 'open-meteo' });
    const result = getOutdoorWindow(weather, 'walk', now);
    expect(formatOutdoorWindow(result)).toBe('7–9 AM');
    expect(result.slots.map(({ chance, uv }) => [chance, uv])).toEqual([[5, 1], [5, 1]]);
    expect(getOutdoorConditions(result.slots)[0].text).toBe('Precip 5% hourly');
  });

  it('does not recommend thunderstorm hours, heavy rain, or overlapping severe alerts', () => {
    const weather = forecast([
      hour(7, { condition: { id: 1276 } }), hour(8, { precip_mm: 10 }), hour(9),
    ], { alerts: [{ severity: 'Severe', effective: '2026-12-15T08:55:00Z', expires: '2026-12-15T09:30:00Z' }] });
    expect(getOutdoorWindow(weather, 'run', now)).toEqual({ kind: 'rough' });
  });

  it('permits a complete window once a severe alert ends', () => {
    const weather = forecast([hour(7), hour(8), hour(9)], {
      alerts: [{ severity: 'Severe', effective: '2026-12-15T06:00:00Z', expires: '2026-12-15T08:00:00Z' }],
    });
    expect(formatOutdoorWindow(getOutdoorWindow(weather, 'walk', now))).toBe('8–10 AM');
  });

  it('keeps the hour after a storm and hours with freezing rain out of the ranking', () => {
    const weather = forecast([
      hour(7, { condition: { id: 1276 } }), hour(8), hour(9, { condition: { id: 1198 } }), hour(10),
    ]);
    expect(formatOutdoorWindow(getOutdoorWindow(weather, 'run', now))).toBe('10–11 AM');
  });

  it('uses apparent heat for runs and distinguishes likely rain from heavy rain', () => {
    const weather = forecast([
      hour(7, { feels_like_c: 33 }), hour(8, { chance_of_rain: 90, precip_mm: 0.1 }),
    ]);
    const result = getOutdoorWindow(weather, 'run', now);
    expect(formatOutdoorWindow(result)).toBe('8–9 AM');
    expect(getOutdoorConditions(result.slots)[0].text).toBe('Rain 90% hourly');
  });

  it('shows snow probabilities and actionable UV with the correct icons', () => {
    const result = getOutdoorWindow(forecast([hour(7, { chance_of_rain: 0, chance_of_snow: 40, uv: 3 })]), 'run', now);
    expect(getOutdoorConditions(result.slots)).toEqual([
      { kind: 'snow', text: 'Snow 40% hourly' }, { kind: 'wind', text: 'Wind 10 km/h' }, { kind: 'uv', text: 'UV 3' },
    ]);
  });

  it('does not bridge gaps, ambiguous clocks, or missing rainfall readings', () => {
    const hours = [hour(7), hour(7), hour(8), hour(10, { chance_of_rain: null }), hour(11)];
    expect(getOutdoorWindow(forecast(hours), 'walk', now)).toEqual({ kind: 'unavailable' });
  });

  it('formats the city time and labels the next local day', () => {
    const hours = [{
      ...hour(0), time: '2026-12-16 00:00', is_day: 0, uv: null,
    }];
    const result = getOutdoorWindow(forecast(hours, { location: { timezone: 'Asia/Kolkata' } }), 'run', new Date('2026-12-15T18:00:00Z'));
    expect(formatOutdoorWindow(result)).toBe('Tomorrow, 12–1 AM');
    expect(getOutdoorConditions(result.slots)).toContainEqual({ kind: 'dark', text: 'After dark' });
    expect(getOutdoorConditions(result.slots).some(({ kind }) => kind === 'uv')).toBe(false);
  });
});
