import { CACHE_TTL } from './weatherCache';

export const REFRESH_COOLDOWN = 60_000;
const MAX_RETRY_DELAY = 15 * 60_000;

// null means wait for a visibility/focus/network/busy-state change, not a timer.
export function getAutoRefreshDelay({
  now, updatedAt, lastAttemptAt, failures = 0, retryAt = 0, jitter = 0,
  visible, focused, online, busy,
}) {
  if (!visible || !focused || !online || busy) return null;
  const retryDelay = failures
    ? Math.min(REFRESH_COOLDOWN * 2 ** Math.min(failures - 1, 4), MAX_RETRY_DELAY)
    : REFRESH_COOLDOWN;
  return Math.max(0, Math.max(
    updatedAt + CACHE_TTL + jitter,
    lastAttemptAt + retryDelay,
    retryAt,
  ) - now);
}

export function getRetryAfterMs(value, now = Date.now()) {
  if (!value) return 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - now) : 0;
}
