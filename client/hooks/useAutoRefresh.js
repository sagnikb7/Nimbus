import { useEffect, useRef } from 'react';
import { getCached, getLocationKey } from '../utils/weatherCache';
import { getAutoRefreshDelay } from '../utils/refreshPolicy';

export default function useAutoRefresh({ data, provider, busy, onRefresh }) {
  const latest = useRef({ busy, onRefresh });
  latest.current = { busy, onRefresh };
  const sessionRef = useRef(null);
  const wakeRef = useRef(null);
  const key = getLocationKey(data?.location);

  useEffect(() => {
    if (!key || data?.provider !== provider) return;
    const identity = `${provider}:${key}`;
    if (sessionRef.current?.identity !== identity) {
      sessionRef.current = {
        identity, lastData: data, observedAt: Date.now(), lastAttemptAt: Date.now(),
        failures: 0, retryAt: 0, inFlight: false, jitter: Math.floor(Math.random() * 30_000),
      };
    }
    const session = sessionRef.current;
    if (session.lastData !== data) {
      session.lastData = data;
      session.observedAt = Date.now();
      session.failures = 0;
      session.retryAt = 0;
    }
    let timer;
    let disposed = false;

    function schedule() {
      clearTimeout(timer);
      if (disposed || session.inFlight) return;
      const delay = getAutoRefreshDelay({
        now: Date.now(), updatedAt: getCached(key, provider)?.ts ?? session.observedAt,
        ...session,
        visible: document.visibilityState === 'visible', focused: document.hasFocus(),
        online: navigator.onLine, busy: latest.current.busy,
      });
      if (delay === null) return;
      if (delay > 0) {
        timer = setTimeout(schedule, delay);
        return;
      }
      session.inFlight = true;
      session.lastAttemptAt = Date.now();
      Promise.resolve(latest.current.onRefresh({ automatic: true }))
        .catch(() => { session.failures += 1; })
        .finally(() => {
          session.inFlight = false;
          // A render may have replaced this effect while its request completed.
          if (sessionRef.current === session) wakeRef.current?.();
        });
    }

    wakeRef.current = schedule;
    const events = ['focus', 'blur', 'online', 'offline'];
    events.forEach(event => window.addEventListener(event, schedule));
    document.addEventListener('visibilitychange', schedule);
    schedule();
    return () => {
      disposed = true;
      clearTimeout(timer);
      events.forEach(event => window.removeEventListener(event, schedule));
      document.removeEventListener('visibilitychange', schedule);
      if (wakeRef.current === schedule) wakeRef.current = null;
    };
  }, [data, key, provider, busy]);

  // Manual and automatic requests share the same cooldown and failure budget.
  return function recordRefreshResult({ key: requestKey, provider: requestProvider, startedAt, ok, cancelled, retryAfterMs = 0 }) {
    const session = sessionRef.current;
    if (!session || session.identity !== `${requestProvider}:${requestKey}`) return;
    session.lastAttemptAt = startedAt;
    if (ok) {
      session.failures = 0;
      session.retryAt = 0;
    } else if (!cancelled) {
      session.failures += 1;
      session.retryAt = Date.now() + retryAfterMs;
    }
  };
}
