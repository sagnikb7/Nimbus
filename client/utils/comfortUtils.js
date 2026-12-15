import { getUpcomingHours } from './atmosphereMetrics';

// Nimbus comfort guide. Use the same bands for the reading and the scale.
export const DEW_POINT_BANDS = [
  { label: 'Dry', min: -Infinity, max: 10, description: 'Little moisture in the air.' },
  { label: 'Comfortable', min: 10, max: 16, description: 'The air usually feels comfortable.' },
  { label: 'Humid', min: 16, max: 18, description: 'You may start to notice the moisture.' },
  { label: 'Muggy', min: 18, max: 21, description: 'The air can feel sticky in warm weather.' },
  { label: 'Oppressive', min: 21, max: Infinity, description: 'The air can feel very muggy.' },
];

export function getDewPointBand(celsius) {
  if (!Number.isFinite(celsius)) return null;
  return DEW_POINT_BANDS.find(({ min, max }) => celsius >= min && celsius < max);
}

export function formatDewPoint(value, unit) {
  return Number.isFinite(value) ? `${Number(value.toFixed(1))}°${unit.toUpperCase()}` : '—';
}

export function formatDewPointBand({ min, max }, unit) {
  const threshold = (celsius) => formatDewPoint(unit === 'f' ? celsius * 9 / 5 + 32 : celsius, unit);
  if (!Number.isFinite(min)) return `Under ${threshold(max)}`;
  if (!Number.isFinite(max)) return `${threshold(min)} and up`;
  return `${threshold(min)} to under ${threshold(max)}`;
}

export function getHourlyDewPoints(days, localtime, unit) {
  const hours = getUpcomingHours(days, localtime);
  return hours.some((hour) => Number.isFinite(hour.dewpoint?.[unit])) ? hours : [];
}
