import 'server-only';

/* A sliding-window limiter held in memory. Each server instance counts on its own, so this
   slows a flood rather than promising an exact global number; in return it needs no
   database and adds no latency. */
export function createRateLimiter({ limit, windowMs, maxKeys = 5000 }) {
  const hits = new Map();

  /* Returns 0 when the call is allowed, else the seconds until it would be. */
  return function check(key, now = Date.now()) {
    const since = now - windowMs;
    for (const [k, times] of hits) {
      if (times.at(-1) <= since) hits.delete(k);
    }

    const recent = (hits.get(key) ?? []).filter((time) => time > since);
    if (recent.length >= limit) return Math.ceil((recent[0] + windowMs - now) / 1000);

    recent.push(now);
    // Re-inserting keeps the map ordered by last use, so the oldest key is the one dropped.
    hits.delete(key);
    hits.set(key, recent);
    if (hits.size > maxKeys) hits.delete(hits.keys().next().value);
    return 0;
  };
}
