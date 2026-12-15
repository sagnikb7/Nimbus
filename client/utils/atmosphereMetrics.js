export const UV_BANDS = [
  { min: 0, label: 'Low', range: '0–2' },
  { min: 3, label: 'Moderate', range: '3–5' },
  { min: 6, label: 'High', range: '6–7' },
  { min: 8, label: 'Very high', range: '8–10' },
  { min: 11, label: 'Extreme', range: '11+' },
];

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
    guide: 'Fog, haze, smoke, and precipitation can all reduce visibility. Compare the upcoming hourly readings to see when conditions may improve.',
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
