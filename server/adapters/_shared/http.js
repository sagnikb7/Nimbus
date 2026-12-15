// A deadline applies to both the connection and response body. Optional
// providers/lookup failures can still be handled by the calling adapter.
const UPSTREAM_TIMEOUT_MS = 5000;

async function getJson(url) {
  const signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal });
    if (res.ok) return await res.json();

    // Error responses may contain readable details such as "no matching location".
    const body = await res.json().catch(() => null);
    signal.throwIfAborted();
    const error = new Error(body?.error?.message || body?.reason || `Upstream request failed (${res.status})`);
    error.status = res.status;
    throw error;
  } catch (error) {
    if (signal.aborted) {
      const timeout = new Error('Weather provider timed out');
      timeout.status = 504;
      throw timeout;
    }
    throw error;
  }
}

module.exports = { getJson };
