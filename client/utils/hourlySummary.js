import { SNOW_CODES } from './weatherMood';

const HOUR = 3_600_000;

function localTimestamp(value) {
  // Forecast timestamps are civil times in the selected city. Use UTC as
  // an arithmetic clock so the device's time zone cannot shift the window.
  return Date.parse(`${value?.slice(0, 16).replace(' ', 'T')}Z`);
}

export function getHourlySummary(hours, localtime, tempUnit, provider) {
  const now = localTimestamp(localtime);
  if (!Number.isFinite(now)) return null;

  const end = now + 3 * HOUR;
  const precedingHour = provider === 'open-meteo';
  let peak = 0;
  let type = 'rain';
  const temperatures = [];

  for (const hour of hours) {
    const time = localTimestamp(hour.time);
    const temp = hour.temp?.[tempUnit];
    if (time < end && time + HOUR > now && Number.isFinite(temp)) temperatures.push(Math.round(temp));

    // Open-Meteo attaches hourly precipitation probability to the end of
    // the period. WeatherAPI attaches its probabilities to the start.
    const start = precedingHour ? time - HOUR : time;
    if (!(start < end && start + HOUR > now)) continue;

    const snow = precedingHour
      ? hour.snow_cm > 0 || SNOW_CODES.has(hour.condition?.id)
      : hour.chance_of_snow > (hour.chance_of_rain ?? 0);
    const chance = !precedingHour && snow ? hour.chance_of_snow : hour.chance_of_rain;
    if (Number.isFinite(chance) && chance > peak && chance <= 100) {
      peak = chance;
      type = snow ? (precedingHour ? 'rain or snow' : 'snow') : 'rain';
    }
  }

  if (peak > 0) return `Up to ${Math.max(1, Math.round(peak))}% ${type} chance`;
  if (temperatures.length === 0) return null;

  const low = Math.min(...temperatures);
  const high = Math.max(...temperatures);
  const unit = tempUnit.toUpperCase();
  return low === high ? `${low}°${unit}` : `${low}–${high}°${unit}`;
}
