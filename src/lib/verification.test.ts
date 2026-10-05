import { describe, expect, it } from "vitest";

import {
  buildVerificationUrl,
  createVerificationToken,
  isEmailVerificationEnabled,
  isResendRateLimited,
  isVerificationTokenExpired,
  resendRetryAfterSeconds,
  verificationExpiryDate,
} from "./verification";
import { VERIFICATION_TOKEN_EXPIRY_HOURS } from "./constants";

describe("isEmailVerificationEnabled", () => {
  it("defaults to enabled when the env var is unset", () => {
    expect(isEmailVerificationEnabled(undefined)).toBe(true);
  });

  it.each(["false", "FALSE", " False ", "0", "no", "NO"])(
    "is disabled for %j",
    (value) => {
      expect(isEmailVerificationEnabled(value)).toBe(false);
    },
  );

  it.each([undefined, "", "true", "TRUE", "1", "yes", "anything-else"])(
    "is enabled for %j",
    (value) => {
      expect(isEmailVerificationEnabled(value)).toBe(true);
    },
  );

  it("reads the live env var when called with no arguments", () => {
    const original = process.env.EMAIL_VERIFICATION_ENABLED;
    try {
      process.env.EMAIL_VERIFICATION_ENABLED = "false";
      expect(isEmailVerificationEnabled()).toBe(false);
      delete process.env.EMAIL_VERIFICATION_ENABLED;
      expect(isEmailVerificationEnabled()).toBe(true);
    } finally {
      if (original === undefined) {
        delete process.env.EMAIL_VERIFICATION_ENABLED;
      } else {
        process.env.EMAIL_VERIFICATION_ENABLED = original;
      }
    }
  });
});

describe("createVerificationToken", () => {
  it("returns a 64-char hex string", () => {
    expect(createVerificationToken()).toMatch(/^[0-9a-f]{64}$/);
  });

  it("generates unique tokens", () => {
    expect(createVerificationToken()).not.toBe(createVerificationToken());
  });
});

describe("verificationExpiryDate", () => {
  it("expires ~24h after the given date", () => {
    const from = new Date("2026-10-05T12:00:00Z");
    const expires = verificationExpiryDate(from);
    expect(expires.getTime() - from.getTime()).toBe(
      VERIFICATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000,
    );
  });
});

describe("isVerificationTokenExpired", () => {
  it("treats past expiry as expired", () => {
    const now = new Date("2026-10-05T12:00:00Z");
    expect(
      isVerificationTokenExpired(new Date("2026-10-05T11:59:59Z"), now),
    ).toBe(true);
  });

  it("treats future expiry as valid", () => {
    const now = new Date("2026-10-05T12:00:00Z");
    expect(
      isVerificationTokenExpired(new Date("2026-10-06T12:00:00Z"), now),
    ).toBe(false);
  });

  it("treats the exact expiry moment as expired", () => {
    const now = new Date("2026-10-05T12:00:00Z");
    expect(isVerificationTokenExpired(new Date(now), now)).toBe(true);
  });
});

describe("isResendRateLimited", () => {
  it("rate-limits a freshly created token (full TTL remaining)", () => {
    const now = new Date("2026-10-05T12:00:30Z");
    const expires = new Date("2026-10-06T12:00:00Z");
    expect(isResendRateLimited(expires, now)).toBe(true);
  });

  it("allows resend for an old token (almost expired)", () => {
    const now = new Date("2026-10-06T11:59:00Z");
    const expires = new Date("2026-10-06T12:00:00Z");
    expect(isResendRateLimited(expires, now)).toBe(false);
  });

  it("allows resend for an already-expired token", () => {
    const now = new Date("2026-10-07T12:00:00Z");
    const expires = new Date("2026-10-06T12:00:00Z");
    expect(isResendRateLimited(expires, now)).toBe(false);
  });
});

describe("buildVerificationUrl", () => {  it("builds the verify link for a token", () => {
    expect(buildVerificationUrl("http://localhost:3000", "abc123")).toBe(
      "http://localhost:3000/verify-email?token=abc123",
    );
  });

  it("trims trailing slashes from the base URL", () => {
    expect(buildVerificationUrl("https://example.com///", "abc123")).toBe(
      "https://example.com/verify-email?token=abc123",
    );
  });

  it("URL-encodes the token", () => {
    expect(buildVerificationUrl("http://localhost:3000", "a+b/c")).toBe(
      "http://localhost:3000/verify-email?token=a%2Bb%2Fc",
    );
  });
});

describe("resendRetryAfterSeconds", () => {
  it("returns the full cooldown for a freshly created token", () => {
    const now = new Date("2026-10-05T12:00:00Z");
    const expires = new Date("2026-10-06T12:00:00Z");
    expect(resendRetryAfterSeconds(expires, now)).toBe(60);
  });

  it("returns the remaining wait for a partially aged token", () => {
    const now = new Date("2026-10-05T12:00:30Z");
    const expires = new Date("2026-10-06T12:00:00Z");
    expect(resendRetryAfterSeconds(expires, now)).toBe(30);
  });

  it("never returns less than 1", () => {
    const now = new Date("2026-10-06T11:59:59Z");
    const expires = new Date("2026-10-06T12:00:00Z");
    expect(resendRetryAfterSeconds(expires, now)).toBe(1);
  });
});
