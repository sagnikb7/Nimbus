export const UV_BANDS = [
  { min: 0, label: 'Low', range: '0–2' },
  { min: 3, label: 'Moderate', range: '3–5' },
  { min: 6, label: 'High', range: '6–7' },
  { min: 8, label: 'Very high', range: '8–10' },
  { min: 11, label: 'Extreme', range: '11+' },
];

// Met Office visibility categories, with NWS dense and very dense fog
// thresholds split out below 0.4 km and 0.16 km respectively.
export const VISIBILITY_BANDS = [
  { min: 0, max: 0.16, label: 'Very dense', range: 'Under 160 m', guidance: 'Travel may be hazardous. Consider delaying a trip.' },
  { min: 0.16, max: 0.4, label: 'Dense', range: '160–400 m', guidance: 'Avoid driving in dense fog if possible.' },
  { min: 0.4, max: 1, label: 'Very poor', range: '400 m–1 km', guidance: 'Short sightlines. Slow down and leave extra space.' },
  { min: 1, max: 4, label: 'Poor', range: '1–4 km', guidance: 'Reduced sightlines; watch for quickly changing patches.' },
  { min: 4, max: 10, label: 'Moderate', range: '4–10 km', guidance: 'Distant landmarks may be harder to see.' },
  { min: 10, max: Infinity, label: 'Good', range: '10 km or more', guidance: 'Longer sightlines; check local conditions before travel.' },
];

export function getVisibilityBand(km) {
  if (!Number.isFinite(km) || km < 0) return null;
  return VISIBILITY_BANDS.find(({ min, max }) => km >= min && km < max) ?? null;
}

export function formatVisibilityReading(km) {
  if (!Number.isFinite(km) || km < 0) return { value: '—', unit: '' };
  if (km < 0.1) return { value: Math.round(km * 1000), unit: 'm' };
  return { value: formatMetricNumber(km), unit: 'km' };
}

export const ATMOSPHERE_METRICS = {
  uv: {
    title: 'UV index',
    unit: '',
    summary: 'The UV index measures the strength of ultraviolet radiation at the surface. Higher values mean unprotected skin and eyes can be harmed more quickly.',
    guide: 'When the UV index reaches 3, seek shade and use sun protection such as protective clothing, sunglasses, and sunscreen.',
  },
  cloud_cover: {
    title: 'Cloud cover',
    unit: '%',
    summary: 'Cloud cover estimates how much of the sky is covered by clouds.',
    guide: '0% means clear skies, 50% means about half the sky is covered, and 100% means overcast. Check precipitation separately for the chance and amount of rain.',
  },
  pressure_mb: {
    title: 'Pressure',
    unit: 'hPa',
    summary: 'Atmospheric pressure is the force exerted by the air. The trend at the same location is more useful than comparing a single reading across cities.',
    guide: 'Higher elevations generally have lower surface pressure. A falling reading can accompany an approaching weather system, while a rise can accompany settling conditions.',
  },
  visibility_km: {
    title: 'Visibility',
    unit: 'km',
    summary: 'Visibility estimates how far you can see horizontally. Lower numbers mean distant objects are harder to make out.',
    guide: 'Fog, haze, smoke, and precipitation can all reduce visibility. The guide below describes sightlines, not a guarantee that travel is safe.',
  },
  humidity: {
    title: 'Humidity',
    unit: '%',
    summary: 'Relative humidity compares the amount of water vapor in the air with how much the air could hold at its current temperature.',
    guide: 'Relative humidity can increase as air cools, even without added moisture. Dew point is a better companion reading for judging how muggy warm air may feel.',
  },
};

export function getUVBand(value) {
  if (!Number.isFinite(value) || value < 0) return null;
  return UV_BANDS.findLast(({ min }) => value >= min);
}

export function getUpcomingHours(days, localtime) {
  const start = localtime?.replace('T', ' ').replace(/ (\d):/, ' 0$1:').slice(0, 16);
  if (!start) return [];
  return (days ?? []).flatMap(({ hour }) => hour ?? [])
    .filter((hour) => hour.time?.slice(0, 16) >= start)
    .slice(0, 12);
}

export function getUpcomingMetricHours(days, localtime, metric) {
  const hours = getUpcomingHours(days, localtime);
  return hours.some((hour) => Number.isFinite(hour[metric])) ? hours : [];
}

export const formatMetricNumber = new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format;

const cityHour = new Intl.DateTimeFormat('en', { timeZone: 'UTC', weekday: 'short', hour: 'numeric' });
export function formatMetricHour(time) {
  return cityHour.format(new Date(`${time.slice(0, 16).replace(' ', 'T')}Z`));
}
