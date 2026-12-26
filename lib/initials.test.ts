/**
 * Unit tests for display-name initial extraction used in testimonial avatars.
 */
import { describe, expect, it } from "vitest";

import { getInitials } from "./initials";

describe("getInitials", () => {
  it.each([
    ["Ravi Dubey", "RD"],
    ["  Ravi   Kumar  Dubey ", "RD"],
    ["Ravi", "RA"],
    ["R", "R"],
    ["", "??"],
    ["   ", "??"],
  ])("extracts initials for %j as %j", (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });
});