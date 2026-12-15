import { Body, Illumination, MoonPhase, NextMoonQuarter, Observer, SearchMoonQuarter, SearchRiseSet } from 'astronomy-engine';

const QUARTERS = ['New Moon', 'First Quarter', 'Full Moon', 'Last Quarter'];
const INTERMEDIATE = ['Waxing Crescent', 'Waxing Gibbous', 'Waning Gibbous', 'Waning Crescent'];
const DAY = 86_400_000;

// Search from the current instant so the labels always describe the next
// events, even when a rise or set crosses midnight in the city's time zone.
export function getUpcomingMoonRiseSet(now, latitude, longitude) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
    || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;

  const observer = new Observer(latitude, longitude, 0);
  const rise = SearchRiseSet(Body.Moon, observer, 1, now, 7)?.date ?? null;
  const set = SearchRiseSet(Body.Moon, observer, -1, now, 7)?.date ?? null;
  const next = rise && set ? (rise < set ? 'rise' : 'set') : rise ? 'rise' : set ? 'set' : null;
  const aboveHorizon = next === 'set' ? true : next === 'rise' ? false : null;
  const previous = next
    ? SearchRiseSet(Body.Moon, observer, aboveHorizon ? 1 : -1, now, -7)?.date ?? null
    : null;
  const end = aboveHorizon ? set : rise;
  const progress = previous && end && end > previous
    ? Math.min(1, Math.max(0, (now - previous) / (end - previous)))
    : null;

  return { rise, set, next, aboveHorizon, progress };
}

export function getMoonState(date, event) {
  const angle = MoonPhase(date);
  const nearestQuarter = Math.round(angle / 90);
  const phase = Math.abs(angle - nearestQuarter * 90) <= 6
    ? QUARTERS[nearestQuarter % 4]
    : INTERMEDIATE[Math.floor(angle / 90)];

  return {
    phase: event?.phase ?? phase,
    illumination: Illumination(Body.Moon, date).phase_fraction * 100,
    waxing: angle < 180,
    trend: angle < 180 ? 'Waxing' : 'Waning',
  };
}

function quarterEvent(quarter) {
  return { phase: QUARTERS[quarter.quarter], date: quarter.time.date };
}

export function getUpcomingMoonEvents(date) {
  let quarter = SearchMoonQuarter(date);
  const upcoming = [];
  for (let i = 0; i < QUARTERS.length; i++) {
    upcoming.push(quarterEvent(quarter));
    if (i < QUARTERS.length - 1) quarter = NextMoonQuarter(quarter);
  }

  return {
    next: upcoming[0],
    full: upcoming.find((event) => event.phase === 'Full Moon'),
    new: upcoming.find((event) => event.phase === 'New Moon'),
  };
}

export function resolveMoonTimeZone(timeZone) {
  try {
    return new Intl.DateTimeFormat('en', { timeZone: timeZone || 'UTC' }).resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

export function moonDateKey(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const part = (name) => parts.find(({ type }) => type === name).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function getMoonEventCountdown(now, eventDate, timeZone) {
  const dayNumber = (date) => Date.parse(`${moonDateKey(date, timeZone)}T00:00:00Z`) / DAY;
  const days = dayNumber(eventDate) - dayNumber(now);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

function sampleLocalNoon(day, offsetFormatter) {
  const target = day.getTime();
  let instant = day;
  // Recheck the offset at the resulting instant in case this day changes clocks.
  for (let i = 0; i < 2; i++) {
    const zone = offsetFormatter.formatToParts(instant).find(({ type }) => type === 'timeZoneName').value;
    const [, sign, hours, minutes] = zone.match(/^GMT([+-])(\d{2}):(\d{2})$/) || [];
    const offset = sign ? (Number(hours) * 60 + Number(minutes)) * (sign === '-' ? -1 : 1) : 0;
    instant = new Date(target - offset * 60_000);
  }
  return instant;
}

// The month and day keys are civil dates in timeZone. UTC Date objects below
// carry the calendar labels without applying the browser's own time zone.
export function getMoonMonth(monthKey, timeZone) {
  const [year, month] = monthKey.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  const events = new Map();
  let quarter = SearchMoonQuarter(new Date(start.getTime() - 2 * DAY));
  while (quarter.time.date.getTime() < end.getTime() + 2 * DAY) {
    const event = quarterEvent(quarter);
    events.set(moonDateKey(event.date, timeZone), event);
    quarter = NextMoonQuarter(quarter);
  }

  const offsetFormatter = new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'longOffset' });
  const days = Array.from({ length: (end - start) / DAY }, (_, index) => {
    const day = new Date(Date.UTC(year, month - 1, index + 1, 12));
    const key = day.toISOString().slice(0, 10);
    const event = events.get(key);
    const sample = event?.date ?? sampleLocalNoon(day, offsetFormatter);
    return { key, day, event, ...getMoonState(sample, event) };
  });

  return { days, firstWeekday: start.getUTCDay() };
}
