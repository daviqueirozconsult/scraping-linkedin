/**
 * Limite simples por “slot” temporal (ex.: por segundo).
 * Em produção, prefira Redis + token bucket distribuído entre workers.
 */
export function createRateLimiter({ maxPerWindow, windowMs }) {
  const timestamps = [];
  return async function throttle() {
    const now = Date.now();
    const cutoff = now - windowMs;
    while (timestamps.length && timestamps[0] < cutoff) {
      timestamps.shift();
    }
    if (timestamps.length >= maxPerWindow) {
      const wait = windowMs - (now - timestamps[0]);
      await new Promise((r) => setTimeout(r, Math.max(0, wait)));
      return throttle();
    }
    timestamps.push(Date.now());
  };
}
