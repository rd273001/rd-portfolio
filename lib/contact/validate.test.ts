/**
 * Unit tests for contact request parsing, anti-spam guards, and field errors.
 * Keeps `now` explicit in timing checks so tests are deterministic and fast.
 */
import { describe, expect, it } from "vitest";

import { FIELD_LIMITS, MIN_SUBMIT_MS } from "./limits";
import {
  getFeedbackFieldErrors,
  getInquiryFieldErrors,
  isHoneypotFilled,
  isSubmittedTooFast,
  parseContactRequest,
  reasonLabel,
  validateContactFields,
  type ContactRequest,
} from "./validate";

const TWELVE_HOURS_MS = 1000 * 60 * 60 * 12;

function makeInquiry(
  overrides: Partial<Extract<ContactRequest, { kind: "inquiry" }>> = {},
): Extract<ContactRequest, { kind: "inquiry" }> {
  return {
    kind: "inquiry",
    name: "Ravi Dubey",
    email: "ravi@example.com",
    reason: "role",
    message: "Interested in discussing a frontend engineering role.",
    website: "",
    startedAt: 1_000,
    ...overrides,
  };
}

function makeFeedback(
  overrides: Partial<Extract<ContactRequest, { kind: "feedback" }>> = {},
): Extract<ContactRequest, { kind: "feedback" }> {
  return {
    kind: "feedback",
    name: "Colleague",
    role: "Tech Lead",
    company: "Acme",
    email: "",
    message: "Consistently ships clean production fixes.",
    permissionToPublish: false,
    website: "",
    startedAt: 1_000,
    ...overrides,
  };
}

describe("parseContactRequest", () => {
  it.each([null, "str", {}, { kind: "spam" }])(
    "returns null for invalid payload %j",
    (input) => {
      expect(parseContactRequest(input)).toBeNull();
    },
  );

  it("trims fields, lowercases email, and truncates name for inquiries", () => {
    // Arrange
    const raw = {
      kind: "inquiry",
      name: `  ${"x".repeat(FIELD_LIMITS.name + 15)}  `,
      email: "  RAVI@Example.COM ",
      reason: "  role  ",
      message: "  Hello there, let us talk about the role.  ",
      website: "   ",
      startedAt: 5_000,
    };

    // Act
    const parsed = parseContactRequest(raw);

    // Assert
    expect(parsed).toEqual({
      kind: "inquiry",
      name: "x".repeat(FIELD_LIMITS.name),
      email: "ravi@example.com",
      reason: "role",
      message: "Hello there, let us talk about the role.",
      website: "",
      startedAt: 5_000,
    });
  });

  it("coerces non-string fields to empty strings and non-finite startedAt to 0", () => {
    const parsed = parseContactRequest({
      kind: "inquiry",
      name: 123,
      email: null,
      reason: undefined,
      message: ["msg"],
      website: true,
      startedAt: Number.NaN,
    });
    const stringStartedAt = parseContactRequest({
      kind: "inquiry",
      startedAt: "123",
    });

    expect(parsed).toMatchObject({
      name: "",
      email: "",
      reason: "",
      message: "",
      website: "",
      startedAt: 0,
    });
    expect(stringStartedAt?.startedAt).toBe(0);
  });

  it.each([
    [true, true],
    ["true", true],
    ["on", true],
    ["yes", false],
    [1, false],
    [false, false],
  ])(
    "parses feedback permissionToPublish=%j as %s",
    (rawPermission, expected) => {
      const parsed = parseContactRequest({
        kind: "feedback",
        permissionToPublish: rawPermission,
      });

      expect(parsed?.kind).toBe("feedback");
      if (parsed?.kind === "feedback") {
        expect(parsed.permissionToPublish).toBe(expected);
      }
    },
  );
});

describe("isHoneypotFilled", () => {
  it("returns true when website contains text after parsing", () => {
    const parsed = parseContactRequest({
      kind: "inquiry",
      website: "  https://spam.example  ",
    });

    expect(parsed).not.toBeNull();
    expect(isHoneypotFilled(parsed!)).toBe(true);
  });

  it("returns false when website is blank or whitespace-only", () => {
    const parsed = parseContactRequest({
      kind: "inquiry",
      website: "   ",
    });

    expect(parsed).not.toBeNull();
    expect(isHoneypotFilled(parsed!)).toBe(false);
  });
});

describe("isSubmittedTooFast", () => {
  const baseNow = 100_000_000;

  it("rejects a missing or zero startedAt timestamp", () => {
    expect(isSubmittedTooFast(makeInquiry({ startedAt: 0 }), baseNow)).toBe(
      true,
    );
  });

  it("rejects submissions faster than MIN_SUBMIT_MS and accepts at the exact boundary", () => {
    const justTooFast = makeInquiry({ startedAt: baseNow - (MIN_SUBMIT_MS - 1) });
    const rightAtLimit = makeInquiry({ startedAt: baseNow - MIN_SUBMIT_MS });

    expect(isSubmittedTooFast(justTooFast, baseNow)).toBe(true);
    expect(isSubmittedTooFast(rightAtLimit, baseNow)).toBe(false);
  });

  it("rejects stale forms older than 12 hours", () => {
    const expired = makeInquiry({
      startedAt: baseNow - (TWELVE_HOURS_MS + 1),
    });

    expect(isSubmittedTooFast(expired, baseNow)).toBe(true);
  });

  it("accepts a normal 60-second submission", () => {
    const normal = makeInquiry({ startedAt: baseNow - 60_000 });

    expect(isSubmittedTooFast(normal, baseNow)).toBe(false);
  });
});

describe("getInquiryFieldErrors", () => {
  it("returns an empty object for a valid inquiry", () => {
    expect(getInquiryFieldErrors(makeInquiry())).toEqual({});
  });

  it("reports messages for each invalid inquiry field", () => {
    const errors = getInquiryFieldErrors(
      makeInquiry({
        name: "A",
        email: "not-an-email",
        reason: "hire-me",
        message: "Too short",
      }),
    );

    expect(errors).toEqual({
      name: "Please enter your name.",
      email: "Please enter a valid email.",
      reason: "Please choose a reason.",
      message: "Please write a slightly longer message.",
    });
  });
});

describe("getFeedbackFieldErrors", () => {
  it("allows leaving email blank on feedback", () => {
    expect(getFeedbackFieldErrors(makeFeedback({ email: "" }))).toEqual({});
  });

  it("rejects a malformed email and a role shorter than 2 characters", () => {
    const errors = getFeedbackFieldErrors(
      makeFeedback({ email: "bad-email", role: "E" }),
    );

    expect(errors).toEqual({
      role: "Please add your role.",
      email: "Please enter a valid email, or leave it blank.",
    });
  });
});

describe("validateContactFields", () => {
  it("returns the first error string when invalid and null when valid", () => {
    expect(validateContactFields(makeInquiry())).toBeNull();
    expect(validateContactFields(makeInquiry({ name: "A" }))).toBe(
      "Please enter your name.",
    );
  });
});

describe("reasonLabel", () => {
  it("maps known reason ids to labels and falls back to the raw id", () => {
    expect(reasonLabel("role")).toBe("Software engineering role");
    expect(reasonLabel("xyz")).toBe("xyz");
  });
});