import { test } from "node:test";
import assert from "node:assert/strict";
import { clientIdFromHeaders, createRateLimiter } from "./rate-limit";

test("allows up to the limit per window, then refuses", () => {
  const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, maxClients: 10 });
  assert.equal(limiter.allow("a", 0), true);
  assert.equal(limiter.allow("a", 1), true);
  assert.equal(limiter.allow("a", 2), false);
  assert.equal(limiter.allow("b", 3), true, "other clients have their own count");
  assert.equal(limiter.allow("a", 60_001), true, "allowed again once the window has passed");
});

test("refused requests do not extend the lockout", () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, maxClients: 10 });
  assert.equal(limiter.allow("a", 0), true);
  // Keep retrying through the window.
  for (let t = 1_000; t < 60_000; t += 1_000) assert.equal(limiter.allow("a", t), false);
  assert.equal(limiter.allow("a", 60_001), true);
});

test("expired clients are removed, so memory does not grow without limit", () => {
  const limiter = createRateLimiter({ limit: 5, windowMs: 1_000, maxClients: 3 });
  limiter.allow("a", 0);
  limiter.allow("b", 0);
  limiter.allow("c", 0);
  assert.equal(limiter.size(), 3);
  // A new client after the window: the expired entries are pruned to make room.
  assert.equal(limiter.allow("d", 5_000), true);
  assert.equal(limiter.size(), 1);
});

test("when full of active clients, new clients are refused rather than evicting others", () => {
  const limiter = createRateLimiter({ limit: 5, windowMs: 60_000, maxClients: 2 });
  assert.equal(limiter.allow("a", 0), true);
  assert.equal(limiter.allow("b", 0), true);
  assert.equal(limiter.allow("c", 1), false);
  assert.equal(limiter.allow("a", 2), true, "existing clients keep working");
  assert.equal(limiter.size(), 2);
});

test("client id prefers x-real-ip, then the last x-forwarded-for entry", () => {
  assert.equal(
    clientIdFromHeaders(new Headers({ "x-real-ip": "203.0.113.9", "x-forwarded-for": "1.1.1.1" })),
    "203.0.113.9",
  );
  // The first entry is whatever the client sent; the last was added by our proxy.
  assert.equal(
    clientIdFromHeaders(new Headers({ "x-forwarded-for": "6.6.6.6, 198.51.100.7" })),
    "198.51.100.7",
  );
  assert.equal(clientIdFromHeaders(new Headers({ "x-forwarded-for": " , " })), "unknown");
  assert.equal(clientIdFromHeaders(new Headers()), "unknown");
});
