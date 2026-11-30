// Best-effort, per-instance rate limiting for the summary endpoint.
// State lives in memory, so each server instance counts separately and a restart resets it.
// That is enough to stop casual abuse of a demo; the real cost control is a dedicated API key
// with its own spending limit.

export interface RateLimiterOptions {
  /** Requests allowed per client per window. */
  limit: number;
  windowMs: number;
  /**
   * Most clients tracked at once. When full (after removing expired entries), new clients are
   * refused rather than evicting others, so a flood of fake addresses cannot reset anyone's count.
   */
  maxClients: number;
}

export interface RateLimiter {
  /** Records the request and returns true if it is allowed. Refused requests are not recorded. */
  allow(clientId: string, now: number): boolean;
  /** Number of clients currently tracked (for tests and diagnostics). */
  size(): number;
}

export function createRateLimiter({ limit, windowMs, maxClients }: RateLimiterOptions): RateLimiter {
  const requests = new Map<string, number[]>();

  function prune(now: number) {
    const windowStart = now - windowMs;
    for (const [id, timestamps] of requests) {
      const recent = timestamps.filter((t) => t > windowStart);
      if (recent.length === 0) requests.delete(id);
      else requests.set(id, recent);
    }
  }

  return {
    allow(clientId, now) {
      const windowStart = now - windowMs;
      const recent = (requests.get(clientId) ?? []).filter((t) => t > windowStart);

      if (!requests.has(clientId) && requests.size >= maxClients) {
        prune(now);
        if (requests.size >= maxClients) return false;
      }
      if (recent.length >= limit) {
        requests.set(clientId, recent);
        return false;
      }
      recent.push(now);
      requests.set(clientId, recent);
      return true;
    },
    size() {
      return requests.size;
    },
  };
}

/**
 * Picks the client address to rate-limit by.
 *
 * - `x-real-ip` is set by the hosting proxy (Vercel, nginx) and replaces any client value.
 * - Otherwise the LAST `x-forwarded-for` entry is used: it was added by the proxy nearest to
 *   this server, so the client cannot forge it. Earlier entries can be anything the client sent.
 * - With neither header, all such requests share one "unknown" bucket. That is deliberate: it
 *   fails closed, so requests without an address cannot bypass the limit.
 *
 * Both headers are only trustworthy behind a proxy that sets them (Vercel and most hosts do).
 * Exposed directly to the internet, a client could send its own values; the spending limit on
 * the API key is the backstop for that case.
 */
export function clientIdFromHeaders(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return forwarded?.at(-1) ?? "unknown";
}
