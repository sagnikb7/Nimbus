import { expect, it } from 'vitest';
import { CACHE_TTL } from './weatherCache';
import { getAutoRefreshDelay, getRetryAfterMs, REFRESH_COOLDOWN } from './refreshPolicy';

const minute = 60_000;
const active = {
  now: 20 * minute, updatedAt: 0, lastAttemptAt: 0,
  visible: true, focused: true, online: true, busy: false,
};

it.each([
  { visible: false }, { focused: false }, { online: false }, { busy: true },
])('pauses automatic refresh when the page cannot actively update: %j', state => {
  expect(getAutoRefreshDelay({ ...active, ...state })).toBeNull();
});

it('reuses the 15-minute cache, including data written by another tab', () => {
  expect(CACHE_TTL).toBe(15 * minute);
  expect(getAutoRefreshDelay({ ...active, updatedAt: active.now })).toBe(CACHE_TTL);
  expect(getAutoRefreshDelay(active)).toBe(0);
  expect(getAutoRefreshDelay({ ...active, updatedAt: active.now, jitter: 25_000 })).toBe(CACHE_TTL + 25_000);
});

it('gives startup revalidation a grace period and avoids rapid focus retries', () => {
  expect(getAutoRefreshDelay({ ...active, lastAttemptAt: active.now })).toBe(REFRESH_COOLDOWN);
  expect(getAutoRefreshDelay({ ...active, lastAttemptAt: active.now - 10_000 })).toBe(50_000);
});

it('backs off failures at 1, 2, 4, 8, then 15 minutes and honors longer Retry-After', () => {
  for (const [index, delay] of [1, 2, 4, 8, 15, 15].entries()) {
    expect(getAutoRefreshDelay({ ...active, lastAttemptAt: active.now, failures: index + 1 })).toBe(delay * minute);
  }
  expect(getAutoRefreshDelay({ ...active, retryAt: active.now + 30 * minute })).toBe(30 * minute);
});

it('reads both Retry-After formats without accepting negative or invalid delays', () => {
  const now = Date.parse('2026-12-16T00:00:00Z');
  expect(getRetryAfterMs('120', now)).toBe(120_000);
  expect(getRetryAfterMs('Wed, 16 Dec 2026 00:02:00 GMT', now)).toBe(120_000);
  for (const value of [null, '-5', 'unavailable', 'Tue, 15 Dec 2026 00:00:00 GMT']) {
    expect(getRetryAfterMs(value, now)).toBe(0);
  }
});
