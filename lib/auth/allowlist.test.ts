/**
 * Unit tests for admin email allowlist parsing and authorization checks.
 * Uses `vi.stubEnv` + `vi.unstubAllEnvs` so env changes never leak across tests.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { getAdminAllowlist, isAllowlisted } from "./allowlist";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getAdminAllowlist", () => {
  it("returns an empty list when ADMIN_EMAIL_ALLOWLIST is unset or blank", () => {
    vi.stubEnv("ADMIN_EMAIL_ALLOWLIST", "");
    expect(getAdminAllowlist()).toEqual([]);

    vi.stubEnv("ADMIN_EMAIL_ALLOWLIST", "   , ;  ");
    expect(getAdminAllowlist()).toEqual([]);
  });

  it("splits comma, semicolon, and whitespace separators and normalizes casing", () => {
    // Arrange
    vi.stubEnv(
      "ADMIN_EMAIL_ALLOWLIST",
      "  Ravi@Example.COM, second@example.com;  THIRD@EXAMPLE.COM\nfourth@example.com ",
    );

    // Act
    const result = getAdminAllowlist();

    // Assert
    expect(result).toEqual([
      "ravi@example.com",
      "second@example.com",
      "third@example.com",
      "fourth@example.com",
    ]);
  });
});

describe("isAllowlisted", () => {
  it("returns false for null, undefined, or empty emails", () => {
    vi.stubEnv("ADMIN_EMAIL_ALLOWLIST", "ravi@example.com");

    expect(isAllowlisted(null)).toBe(false);
    expect(isAllowlisted(undefined)).toBe(false);
    expect(isAllowlisted("")).toBe(false);
  });

  it("returns false when the allowlist itself is empty", () => {
    vi.stubEnv("ADMIN_EMAIL_ALLOWLIST", "");

    expect(isAllowlisted("ravi@example.com")).toBe(false);
  });

  it("matches allowlisted emails case-insensitively with surrounding whitespace", () => {
    vi.stubEnv("ADMIN_EMAIL_ALLOWLIST", "ravi@example.com");

    expect(isAllowlisted("  Ravi@Example.com ")).toBe(true);
    expect(isAllowlisted("intruder@example.com")).toBe(false);
  });
});