import { getUpcomingMetricHours } from './atmosphereMetrics';
import { getPrecipIntensity, getPrecipType } from './precipUtils';

const attention = (label, severe = false) => ({
  label,
  severe,
  color: severe ? 'var(--tile-severe)' : 'var(--tile-caution)',
});

export function getAQITileAlert(level, numericAqi, epa) {
  if (!level || (numericAqi != null ? numericAqi <= 100 : !(epa >= 3))) return null;
  return {
    label: level.label,
    color: level.color,
    severe: numericAqi != null ? numericAqi > 200 : epa >= 5,
  };
}

function windAlert(wind) {
  const speed = wind?.speed_kph ?? 0;
  const gust = wind?.gust_kph ?? 0;
  const peak = Math.max(speed, gust);
  if (peak < 62) return null;
  const severe = peak >= 89;
  const label = gust > speed
    ? (severe ? 'Storm-force gusts' : 'Strong gusts')
    : (severe ? 'Storm-force wind' : 'Gale-force wind');
  return attention(label, severe);
}

function rainAlert(days, localtime) {
  const timestamp = (time) => Date.parse(`${time?.replace(/ (\d):/, ' 0$1:').slice(0, 16).replace(' ', 'T')}Z`);
  const start = timestamp(localtime);
  if (!Number.isFinite(start)) return null;
  const hours = getUpcomingMetricHours(days, localtime, 'precip_mm');
  let peak = 0;
  for (const hour of hours) {
    if (timestamp(hour.time) - start > 3 * 3_600_000) break;
    if (!Number.isFinite(hour.precip_mm) || hour.snow_cm > 0 || getPrecipType(hour.condition?.id) === 'snow') continue;
    peak = Math.max(peak, hour.precip_mm);
  }
  const level = getPrecipIntensity(peak)?.key;
  if (level === 'very-heavy') return attention('Very heavy rain forecast', true);
  if (level === 'heavy') return attention('Heavy rain forecast');
  return null;
}

export function getWeatherTileAlerts(current, days, localtime) {
  const visibility = current.visibility_km;
  const lowVisibility = Number.isFinite(visibility) && visibility >= 0 && visibility < 1;
  return {
    precip: rainAlert(days, localtime),
    wind: windAlert(current.wind),
    uv: current.uv >= 11 ? attention('Extreme UV', true)
      : current.uv >= 8 ? attention('Very high UV', true)
      : current.uv >= 6 ? attention('High UV') : null,
    visibility_km: lowVisibility
      ? (visibility <= 0.4 ? attention('Very low visibility', true) : attention('Low visibility'))
      : null,
  };
}
