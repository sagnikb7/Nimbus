import { calculateAQI, getAQILevel, getAQILevelFromEpa } from './aqiUtils';
import { ATMOSPHERE_METRICS } from './atmosphereMetrics';

const ORDERED_PAGES = [
  ['precip', 'Precipitation'],
  ['aqi', 'Air quality'],
  ['wind', 'Wind'],
  ['moon', 'Moon phases'],
  ['humidity', ATMOSPHERE_METRICS.humidity.title],
  ['dewpoint', 'Dew point'],
  ['uv', ATMOSPHERE_METRICS.uv.title],
  ['cloud_cover', ATMOSPHERE_METRICS.cloud_cover.title],
  ['visibility_km', ATMOSPHERE_METRICS.visibility_km.title],
  ['pressure_mb', ATMOSPHERE_METRICS.pressure_mb.title],
];

export function getWeatherDetailPages(current, tempUnit) {
  if (!current) return { pages: [], aqi: {} };

  const numeric = calculateAQI(current.air_quality)?.aqi;
  const epa = current.air_quality?.epa_index;
  const level = numeric != null ? getAQILevel(numeric) : epa != null ? getAQILevelFromEpa(epa) : null;
  const pages = ORDERED_PAGES.filter(([id]) => {
    if (id === 'aqi') return Boolean(level);
    if (id === 'dewpoint') return Number.isFinite(current.dewpoint?.[tempUnit]);
    return !Object.hasOwn(ATMOSPHERE_METRICS, id) || Number.isFinite(current[id]);
  }).map(([id, title]) => ({ id, title }));

  return { pages, aqi: { numeric, epa, level } };
}

export function getWeatherDetailNeighbors(pages, activeId) {
  const index = pages.findIndex(({ id }) => id === activeId);
  if (index < 0 || pages.length < 2) return {};
  return {
    previous: pages[(index + pages.length - 1) % pages.length],
    next: pages[(index + 1) % pages.length],
  };
}
