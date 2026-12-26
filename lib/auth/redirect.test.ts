/**
 * Unit tests for post-login redirect sanitization in `/admin/login`.
 * Ensures redirects stay strictly inside `/admin/*` and block open redirects.
 */
import { describe, expect, it } from "vitest";

import { DEFAULT_ADMIN_PATH, safeAdminCallbackUrl } from "./redirect";

describe("safeAdminCallbackUrl", () => {
  it.each([undefined, null, "", "   "])(
    "falls back to DEFAULT_ADMIN_PATH for empty input %j",
    (input) => {
      expect(safeAdminCallbackUrl(input)).toBe(DEFAULT_ADMIN_PATH);
    },
  );

  it.each([
    "/admin/job-prep",
    "/admin/feedback?status=pending",
    "/admin/analytics",
  ])("preserves valid internal admin route %j", (route) => {
    expect(safeAdminCallbackUrl(route)).toBe(route);
  });

  it.each(["/admin/login", "/admin/login?callbackUrl=/admin"])(
    "blocks login redirect loops for %j",
    (route) => {
      expect(safeAdminCallbackUrl(route)).toBe(DEFAULT_ADMIN_PATH);
    },
  );

  it.each([
    "/",
    "/work/dfc-app",
    "https://evil.com/phish",
    "//evil.com/phish",
    "http://[::1",
  ])("rejects non-admin, external, or malformed URL %j", (input) => {
    expect(safeAdminCallbackUrl(input)).toBe(DEFAULT_ADMIN_PATH);
  });

  it("strips external origins while keeping safe /admin/* paths", () => {
    expect(safeAdminCallbackUrl("https://evil.com/admin/resume")).toBe(
      "/admin/resume",
    );
  });
});