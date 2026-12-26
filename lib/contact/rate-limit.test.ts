/**
 * Unit tests for request IP extraction and sliding window rate limiting.
 * Uses unique keys per test and explicit `now` values so tests stay deterministic
 * even though buckets live in a module-level Map.
 */
import { describe, expect, it } from "vitest";

import { consumeRateLimit, getRequestIp, getRequestIpFromHeaders } from "./rate-limit";

let keyCounter = 0;

function uniqueKey(prefix: string): string {
  keyCounter += 1;
  return `${prefix}-${keyCounter}`;
}

describe("getRequestIpFromHeaders", () => {
  it("extracts the first trimmed IP from multi-hop x-forwarded-for", () => {
    const headers = new Headers({
      "x-forwarded-for": " 203.0.113.5 , 10.0.0.1 ",
      "x-real-ip": "198.51.100.9",
    });

    expect(getRequestIpFromHeaders(headers)).toBe("203.0.113.5");
  });

  it("falls back to x-real-ip when x-forwarded-for is absent", () => {
    const headers = new Headers({ "x-real-ip": "198.51.100.9" });

    expect(getRequestIpFromHeaders(headers)).toBe("198.51.100.9");
  });

  it("returns unknown when no proxy IP header is present", () => {
    expect(getRequestIpFromHeaders(new Headers())).toBe("unknown");
  });
});

describe("getRequestIp", () => {
  it("reads IP headers from a standard Request object", () => {
    const request = new Request("https://ravidubey.in/api/contact", {
      headers: { "x-forwarded-for": "192.0.2.42, 10.0.0.2" },
    });

    expect(getRequestIp(request)).toBe("192.0.2.42");
  });
});

describe("consumeRateLimit", () => {
  it("allows requests up to max and blocks the next one", () => {
    // Arrange
    const key = uniqueKey("max-cap");
    const now = 1_000_000;
    const options = { max: 3, windowMs: 60_000 };

    // Act & Assert
    expect(consumeRateLimit(key, now, options)).toBe(true);
    expect(consumeRateLimit(key, now + 10, options)).toBe(true);
    expect(consumeRateLimit(key, now + 20, options)).toBe(true);
    expect(consumeRateLimit(key, now + 30, options)).toBe(false);
  });

  it("resets the bucket at the exact windowMs boundary", () => {
    const key = uniqueKey("window-reset");
    const start = 2_000_000;
    const windowMs = 10_000;
    const options = { max: 1, windowMs };

    expect(consumeRateLimit(key, start, options)).toBe(true);
    expect(consumeRateLimit(key, start + windowMs - 1, options)).toBe(false);
    expect(consumeRateLimit(key, start + windowMs, options)).toBe(true);
  });

  it("tracks separate keys independently", () => {
    const firstKey = uniqueKey("ip-a");
    const secondKey = uniqueKey("ip-b");
    const now = 3_000_000;
    const options = { max: 1, windowMs: 60_000 };

    expect(consumeRateLimit(firstKey, now, options)).toBe(true);
    expect(consumeRateLimit(firstKey, now, options)).toBe(false);
    expect(consumeRateLimit(secondKey, now, options)).toBe(true);
  });
});