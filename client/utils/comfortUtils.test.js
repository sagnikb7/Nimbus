import { expect, it } from 'vitest';
import { formatDewPointBand, getDewPointBand, getHourlyDewPoints } from './comfortUtils';

it.each([[9.9, 'Dry'], [10, 'Comfortable'], [14, 'Comfortable'], [16, 'Humid'], [18, 'Muggy'], [21, 'Oppressive']])(
  'places %s°C in the %s comfort band',
  (value, label) => expect(getDewPointBand(value).label).toBe(label),
);

it('converts the displayed thresholds without changing the comfort band', () => {
  expect(formatDewPointBand(getDewPointBand(14), 'f')).toBe('50°F to under 60.8°F');
  expect(getDewPointBand(null)).toBeNull();
});

it('skips past hours and keeps gaps for unavailable city-local readings', () => {
  const hours = [
    { time: '2026-12-15 22:00', dewpoint: { c: 2, f: 35.6 } },
    { time: '2026-12-15 23:00' },
    { time: '2026-12-16 00:00', dewpoint: { c: 0, f: 32 } },
  ];
  expect(getHourlyDewPoints([{ hour: hours }], '2026-12-15 22:30', 'c')).toEqual(hours.slice(1));
  expect(getHourlyDewPoints([{ hour: hours.slice(0, 2) }], '2026-12-15 22:30', 'c')).toEqual([]);
  expect(getHourlyDewPoints([{ hour: hours }], '2026-12-15 9:30', 'c')).toEqual(hours);
});
