import { describe, expect, it } from 'vitest';
import { getMoonEventCountdown, getMoonMonth, getMoonState, getUpcomingMoonEvents, getUpcomingMoonRiseSet, moonDateKey, resolveMoonTimeZone } from './moon';

describe('lunar calendar', () => {
  const now = new Date('2026-12-15T12:00:00Z');

  it('finds major events in order and agrees with the USNO December 2026 full moon', () => {
    const { next, full, new: newMoon } = getUpcomingMoonEvents(now);

    expect(next.phase).toBe('First Quarter');
    expect(next.date.getTime()).toBeGreaterThan(now.getTime());
    expect(full.date.getTime()).toBeGreaterThan(next.date.getTime());
    expect(newMoon.date.getTime()).toBeGreaterThan(full.date.getTime());
    // https://aa.usno.navy.mil/calculated/moon/phases?year=2026
    expect(Math.abs(full.date - Date.parse('2026-12-24T01:28:00Z'))).toBeLessThan(120_000);
    expect(getMoonState(full.date).illumination).toBeGreaterThan(99);
  });

  it('places the same full moon on the appropriate local date on either side of midnight', () => {
    const kolkata = getMoonMonth('2026-12', 'Asia/Kolkata');
    const losAngeles = getMoonMonth('2026-12', 'America/Los_Angeles');
    const fullDay = ({ days }) => days.find(({ event }) => event?.phase === 'Full Moon');

    expect(kolkata.days).toHaveLength(31);
    expect(kolkata.firstWeekday).toBe(2);
    expect(fullDay(kolkata).key).toBe('2026-12-24');
    expect(fullDay(losAngeles).key).toBe('2026-12-23');
    expect(fullDay(kolkata).event.date).toEqual(fullDay(losAngeles).event.date);
  });

  it('handles leap months and derives today from the selected city clock', () => {
    expect(getMoonMonth('2028-02', 'Pacific/Auckland').days).toHaveLength(29);
    const instant = new Date('2026-12-31T21:00:00Z');
    expect(moonDateKey(instant, 'Asia/Kolkata')).toBe('2027-01-01');
    expect(moonDateKey(instant, 'America/Los_Angeles')).toBe('2026-12-31');
    expect(resolveMoonTimeZone('invalid-zone')).toBe('UTC');
  });

  it('orders the next moonrise and moonset from the current instant', () => {
    const horizon = getUpcomingMoonRiseSet(now, 22.57, 88.36);
    expect(horizon.rise.getTime()).toBeGreaterThan(now.getTime());
    expect(horizon.set.getTime()).toBeGreaterThan(now.getTime());
    expect(horizon.next).toBe(horizon.rise < horizon.set ? 'rise' : 'set');
    expect(horizon.aboveHorizon).toBe(horizon.next === 'set');
    expect(horizon.progress).toBeGreaterThanOrEqual(0);
    expect(horizon.progress).toBeLessThanOrEqual(1);
    expect(getUpcomingMoonRiseSet(now, NaN, 88.36)).toBeNull();
  });

  it('counts calendar days in the city rather than elapsed 24-hour periods', () => {
    const beforeMidnight = new Date('2026-12-15T18:20:00Z'); // 11:50 PM in Kolkata
    expect(getMoonEventCountdown(beforeMidnight, new Date('2026-12-15T18:40:00Z'), 'Asia/Kolkata')).toBe('Tomorrow');
    expect(getMoonEventCountdown(beforeMidnight, new Date('2026-12-18T06:00:00Z'), 'Asia/Kolkata')).toBe('In 3 days');
    expect(getMoonEventCountdown(beforeMidnight, new Date('2026-12-15T18:25:00Z'), 'Asia/Kolkata')).toBe('Today');
  });
});
