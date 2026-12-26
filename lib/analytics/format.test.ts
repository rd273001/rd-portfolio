/**
 * Unit tests for UTC day formatting used by `/admin/analytics`.
 * Extracted out of the Server Component so the past "Dec NaN" Postgres
 * timestamp bug stays regression-tested without rendering React or querying Supabase.
 */
import { describe, expect, it } from "vitest";

import { formatUtcDay } from "./format";

describe("formatUtcDay", () => {
  it.each([
    ["2026-12-22", "Dec 22"],
    ["2026-01-05", "Jan 5"],
    // Postgres `generate_series` returns timestamptz strings that previously caused "Dec NaN".
    ["2026-12-22 00:00:00+00", "Dec 22"],
    ["2026-07-04T00:00:00Z", "Jul 4"],
    ["  2026-03-09  ", "Mar 9"],
  ])("formats %j as %j", (input, expected) => {
    expect(formatUtcDay(input)).toBe(expected);
  });

  it.each([
    "2026-13-01",
    "2026-00-10",
    "2026-12-32",
    "2026-12-00",
    "not-a-date",
  ])("returns invalid input %j unchanged", (invalid) => {
    expect(formatUtcDay(invalid)).toBe(invalid);
  });
});