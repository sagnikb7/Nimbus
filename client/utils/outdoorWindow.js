import { STORM_CODES } from './weatherMood';

const HOUR = 3_600_000;
const LOOKAHEAD = 12 * HOUR;

export const OUTDOOR_ACTIVITIES = {
  walk: { label: 'Walk', hours: 2, comfortable: [12, 27], weights: { rain: 1, wind: 1, uv: 1, temperature: 1, wait: 1 } },
  run: { label: 'Run', hours: 1, comfortable: [8, 21], weights: { rain: 0.8, wind: 1.1, uv: 1.6, temperature: 2, wait: 0.8 } },
  commute: { label: 'Commute', hours: 1, comfortable: [10, 29], weights: { rain: 1.5, wind: 1, uv: 0.6, temperature: 0.7, wait: 2.5 } },
};

function wallHour(time) {
  return Date.parse(`${time?.replace(/ (\d):/, ' 0$1:').slice(0, 16).replace(' ', 'T')}Z`);
}

// Represent city-local calendar fields on a UTC clock for consistent arithmetic
// and labels. These values are civil timestamps, not actual UTC event times.
function cityClock(timeZone) {
  const options = {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  };
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat('en', { ...options, timeZone: timeZone || 'UTC' });
  } catch {
    formatter = new Intl.DateTimeFormat('en', { ...options, timeZone: 'UTC' });
  }

  return (date) => {
    const parts = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]));
    return Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`);
  };
}

function getAlertIntervals(alerts, clock) {
  return (alerts ?? [])
    .filter((alert) => /^(severe|extreme)$/i.test(alert.severity?.trim()))
    .map((alert) => {
      const limit = (value, fallback) => {
        if (typeof value !== 'string') return fallback;
        const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
        const parsed = hasOffset ? Date.parse(value) : wallHour(value);
        if (!Number.isFinite(parsed)) return fallback;
        return hasOffset ? clock(new Date(parsed)) : parsed;
      };
      return {
        start: limit(alert.effective, -Infinity),
        end: limit(alert.expires, Infinity),
      };
    });
}

function getSlot(rows, start, precedingHour) {
  const row = rows.get(start);
  const period = precedingHour ? rows.get(start + HOUR) : row;
  if (!row || !period) return null;

  const rain = period.chance_of_rain;
  const amount = period.precip_mm;
  const speed = row.wind?.speed_kph;
  const temp = row.temp?.c;
  if (!Number.isFinite(rain) || !Number.isFinite(amount) || !Number.isFinite(speed) || !Number.isFinite(temp)) return null;

  const gust = period.wind?.gust_kph;
  return {
    rain,
    amount,
    speed,
    temp,
    gust: Number.isFinite(gust) ? gust : null,
    uv: Number.isFinite(period.uv) ? period.uv : null,
    daylight: row.is_day == null ? null : Boolean(row.is_day),
    storm: STORM_CODES.has(period.condition?.id) || STORM_CODES.has(row.condition?.id),
  };
}

function scoreWindow(slots, activity, start, now) {
  const rain = Math.max(...slots.map((slot) => slot.rain));
  const amount = slots.reduce((total, slot) => total + slot.amount, 0);
  const wind = Math.max(...slots.map((slot) => Math.max(slot.speed, slot.gust ?? slot.speed)));
  const uv = Math.max(...slots.map((slot) => slot.uv ?? 3));
  const [low, high] = activity.comfortable;
  const temperature = Math.max(...slots.map((slot) => Math.max(0, low - slot.temp, slot.temp - high)));
  const weights = activity.weights;
  const darkness = slots.some((slot) => slot.daylight === false) ? 12 : 0;
  return weights.rain * (rain + 10 * amount) + weights.wind * wind * 0.75
    + weights.uv * uv * 6 + weights.temperature * temperature * 2 + darkness
    + weights.wait * (start - now) / HOUR;
}

export function getOutdoorWindow(weather, activityId, now = new Date()) {
  const activity = OUTDOOR_ACTIVITIES[activityId];
  const clock = cityClock(weather.location?.timezone);
  const localNow = clock(now);
  const alertIntervals = getAlertIntervals(weather.alerts, clock);
  const rows = new Map();
  for (const day of weather.daily ?? []) {
    for (const hour of day.hour ?? []) {
      const time = wallHour(hour.time);
      // Repeated civil times can occur when clocks go back. Do not guess which
      // of the two readings applies to this window.
      if (Number.isFinite(time)) rows.set(time, rows.has(time) ? null : hour);
    }
  }

  let complete = false;
  let best = null;
  const precedingHour = weather.provider === 'open-meteo';
  const startHour = Math.ceil(localNow / HOUR) * HOUR;

  for (let start = startHour; start + activity.hours * HOUR <= localNow + LOOKAHEAD; start += HOUR) {
    const end = start + activity.hours * HOUR;
    const slots = Array.from({ length: activity.hours }, (_, offset) => getSlot(rows, start + offset * HOUR, precedingHour));
    if (slots.some((slot) => slot === null)) continue;
    complete = true;
    if (alertIntervals.some((alert) => start < alert.end && end > alert.start)) continue;
    if (slots.some(({ rain, amount, speed, gust, uv, storm, temp }) => (
      storm || rain >= 80 || amount >= 7.6 || Math.max(speed, gust ?? speed) >= 62
        || uv >= 8 || temp >= 35 || temp <= -10
    ))) continue;

    const score = scoreWindow(slots, activity, start, localNow);
    if (!best || score < best.score) best = { start, end, score, slots };
  }

  if (!best) return { kind: complete ? 'rough' : 'unavailable' };
  return { kind: 'window', ...best, today: localNow };
}

const timeFormat = new Intl.DateTimeFormat('en', { timeZone: 'UTC', hour: 'numeric', hour12: true });
const readableDay = new Intl.DateTimeFormat('en', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
const dayNumber = (timestamp) => Math.floor(timestamp / (24 * HOUR));

export function formatOutdoorWindow({ start, end, today }) {
  const first = timeFormat.format(start);
  const last = timeFormat.format(end);
  const prefix = dayNumber(start) === dayNumber(today) ? ''
    : dayNumber(start) === dayNumber(today) + 1 ? 'Tomorrow, ' : `${readableDay.format(start)}, `;
  if (dayNumber(start) !== dayNumber(end)) return `${prefix}${first} – ${readableDay.format(end)}, ${last}`;
  return `${prefix}${first.slice(-2) === last.slice(-2) ? first.slice(0, -3) : first}–${last}`;
}

export function describeOutdoorWindow(slots) {
  const peakRain = Math.round(Math.max(...slots.map((slot) => slot.rain)));
  const total = slots.reduce((sum, slot) => sum + slot.amount, 0);
  const wind = Math.round(Math.max(...slots.map((slot) => slot.speed)));
  const gust = Math.round(Math.max(...slots.map((slot) => slot.gust ?? 0)));
  const rain = peakRain === 0 && total === 0 ? 'No rain in the forecast'
    : peakRain === 0 ? `About ${Math.round(total * 10) / 10} mm of precipitation forecast`
    : peakRain <= 25 ? `Low rain chance (up to ${peakRain}% per hour)`
    : `Up to ${peakRain}% rain chance per hour`;
  const facts = [rain, gust > Math.max(25, wind + 5) ? `gusts up to ${gust} km/h` : `wind up to ${wind} km/h`];
  if (slots.every(({ uv }) => uv != null)) facts.push(`UV up to ${Math.round(Math.max(...slots.map((slot) => slot.uv)) * 10) / 10}`);
  if (slots.every(({ daylight }) => daylight === false)) facts.push('after dark');
  else if (slots.some(({ daylight }) => daylight === false)) facts.push('partly after dark');
  return `${facts.join(' · ')}.`;
}
