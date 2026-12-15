import { expect, it } from 'vitest';
import { formatVisibilityReading, getUpcomingMetricHours, getUVBand, getVisibilityBand } from './atmosphereMetrics';

it.each([[0, 'Low'], [3, 'Moderate'], [6, 'High'], [8, 'Very high'], [11, 'Extreme']])(
  'classifies UV %s as %s',
  (value, label) => expect(getUVBand(value)?.label).toBe(label),
);

it('keeps a gap for missing readings, keeps zero, and skips past hours', () => {
  const past = { time: '2026-12-15 08:00', cloud_cover: 50 };
  const missing = { time: '2026-12-15 10:00', cloud_cover: null };
  const clear = { time: '2026-12-15 11:00', cloud_cover: 0 };
  expect(getUpcomingMetricHours([{ hour: [past, missing, clear] }], '2026-12-15 9:30', 'cloud_cover')).toEqual([missing, clear]);
});

it.each([[0.0015, 'Very dense'], [0.2, 'Dense'], [0.6, 'Very poor'], [2, 'Poor'], [5, 'Moderate'], [10, 'Good']])(
  'classifies %s km visibility as %s',
  (km, label) => expect(getVisibilityBand(km)?.label).toBe(label),
);

it('uses metres for very short visibility instead of displaying zero kilometres', () => {
  expect(formatVisibilityReading(0.0015)).toEqual({ value: 2, unit: 'm' });
  expect(formatVisibilityReading(2)).toEqual({ value: '2', unit: 'km' });
});
