import { describe, expect, it, afterEach } from "vitest";

import {
  buildRateLimitKey,
  checkRateLimit,
  enforceRateLimit,
  formatTooManyMessage,
  getClientIpFromHeaders,
  isRateLimitConfigured,
  retryAfterSecondsFromReset,
} from "./rate-limit";

function headers(entries: Record<string, string>): Headers {
  return new Headers(entries);
}

describe("isRateLimitConfigured", () => {
  it("is false when both vars are missing", () => {
    expect(isRateLimitConfigured({})).toBe(false);
  });

  it("is false when only one var is set", () => {
    expect(
      isRateLimitConfigured({
        UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      }),
    ).toBe(false);
    expect(
      isRateLimitConfigured({
        UPSTASH_REDIS_REST_TOKEN: "token",
      }),
    ).toBe(false);
  });

  it("is true when both vars are set", () => {
    expect(
      isRateLimitConfigured({
        UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
        UPSTASH_REDIS_REST_TOKEN: "token",
      }),
    ).toBe(true);
  });
});

describe("getClientIpFromHeaders", () => {
  it("prefers the first x-forwarded-for entry", () => {
    expect(
      getClientIpFromHeaders(
        headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }),
      ),
    ).toBe("1.2.3.4");
  });

  it("trims whitespace around the forwarded IP", () => {
    expect(
      getClientIpFromHeaders(headers({ "x-forwarded-for": "  9.9.9.9 " })),
    ).toBe("9.9.9.9");
  });

  it("falls back to x-real-ip", () => {
    expect(getClientIpFromHeaders(headers({ "x-real-ip": "2.3.4.5" }))).toBe(
      "2.3.4.5",
    );
  });

  it("returns unknown when no IP headers are present", () => {
    expect(getClientIpFromHeaders(headers({}))).toBe("unknown");
  });

  it("skips an empty forwarded entry and returns unknown", () => {
    expect(getClientIpFromHeaders(headers({ "x-forwarded-for": " " }))).toBe(
      "unknown",
    );
  });
});

describe("buildRateLimitKey", () => {
  it("keys by prefix + IP when no email is given", () => {
    expect(buildRateLimitKey("register", "1.2.3.4")).toBe("register:1.2.3.4");
  });

  it("appends the normalized email when given", () => {
    expect(
      buildRateLimitKey("login", "1.2.3.4", "  User@Example.COM "),
    ).toBe("login:1.2.3.4:user@example.com");
  });
});

describe("formatTooManyMessage", () => {
  it("uses seconds below 60", () => {
    expect(formatTooManyMessage(30)).toBe(
      "Too many attempts. Please try again in 30 seconds.",
    );
  });

  it("uses the singular second for 1", () => {
    expect(formatTooManyMessage(1)).toBe(
      "Too many attempts. Please try again in 1 second.",
    );
  });

  it("uses minutes for waits of 60s or more", () => {
    expect(formatTooManyMessage(90)).toBe(
      "Too many attempts. Please try again in 2 minutes.",
    );
  });

  it("uses the singular minute around 60s", () => {
    expect(formatTooManyMessage(60)).toBe(
      "Too many attempts. Please try again in 1 minute.",
    );
  });

  it("clamps non-positive waits to 1 second", () => {
    expect(formatTooManyMessage(0)).toBe(
      "Too many attempts. Please try again in 1 second.",
    );
  });
});

describe("retryAfterSecondsFromReset", () => {
  it("returns the ceiling of the remaining seconds", () => {
    expect(retryAfterSecondsFromReset(61_500, 60_000)).toBe(2);
  });

  it("never returns less than 1", () => {
    expect(retryAfterSecondsFromReset(60_000, 60_000)).toBe(1);
    expect(retryAfterSecondsFromReset(50_000, 60_000)).toBe(1);
  });
});

describe("fail-open behavior without Upstash env", () => {
  const originalUrl = process.env.UPSTASH_REDIS_REST_URL;
  const originalToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  afterEach(() => {
    if (originalUrl === undefined) {
      delete process.env.UPSTASH_REDIS_REST_URL;
    } else {
      process.env.UPSTASH_REDIS_REST_URL = originalUrl;
    }
    if (originalToken === undefined) {
      delete process.env.UPSTASH_REDIS_REST_TOKEN;
    } else {
      process.env.UPSTASH_REDIS_REST_TOKEN = originalToken;
    }
  });

  it("checkRateLimit allows the request when unconfigured", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    await expect(checkRateLimit("register", "register:1.2.3.4")).resolves.toEqual({
      success: true,
      limit: 0,
      remaining: 0,
      reset: 0,
    });
  });

  it("enforceRateLimit returns null (lets the route continue) when unconfigured", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    const request = new Request("http://localhost:3000/api/auth/register", {
      headers: { "x-forwarded-for": "1.2.3.4" },
    });
    await expect(enforceRateLimit(request, "register")).resolves.toBeNull();
  });
});
