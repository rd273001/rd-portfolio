/**
 * Unit tests for admin-editable testimonial trimming and validation.
 * Uses shared `FIELD_LIMITS` via the `@/` path alias so rules stay in sync.
 */
import { describe, expect, it } from "vitest";

import { FIELD_LIMITS } from "@/lib/contact/limits";

import {
  trimFeedbackFields,
  validateFeedbackFields,
  type FeedbackEditableFields,
} from "./validation";

const validFields: FeedbackEditableFields = {
  name: "Ravi",
  role: "Engineer",
  company: "",
  quote: "Great to work with on releases.",
};

describe("trimFeedbackFields", () => {
  it("trims surrounding whitespace on all four fields", () => {
    // Arrange
    const raw: FeedbackEditableFields = {
      name: "  Ravi Dubey  ",
      role: "\tSoftware Engineer\n",
      company: "  DFC  ",
      quote: "  Reliable shipper on production apps.  ",
    };

    // Act
    const trimmed = trimFeedbackFields(raw);

    // Assert
    expect(trimmed).toEqual({
      name: "Ravi Dubey",
      role: "Software Engineer",
      company: "DFC",
      quote: "Reliable shipper on production apps.",
    });
  });
});

describe("validateFeedbackFields", () => {
  it("returns no errors for a valid submission", () => {
    expect(validateFeedbackFields(validFields)).toEqual({});
  });

  it("rejects a name shorter than 2 characters", () => {
    const errors = validateFeedbackFields({ ...validFields, name: "R" });

    expect(errors).toEqual({
      name: "Please enter a name (at least 2 characters).",
    });
  });

  it("enforces the exact maximum name length boundary", () => {
    // Arrange: one character over vs exactly at the limit
    const overLimit = "a".repeat(FIELD_LIMITS.name + 1);
    const atLimit = "a".repeat(FIELD_LIMITS.name);

    // Act & Assert
    expect(validateFeedbackFields({ ...validFields, name: overLimit })).toEqual({
      name: `Name must be ${FIELD_LIMITS.name} characters or fewer.`,
    });
    expect(validateFeedbackFields({ ...validFields, name: atLimit })).toEqual(
      {},
    );
  });

  it("validates role minimum and maximum lengths", () => {
    const tooShort = validateFeedbackFields({ ...validFields, role: "" });
    const tooLong = validateFeedbackFields({
      ...validFields,
      role: "a".repeat(FIELD_LIMITS.role + 1),
    });

    expect(tooShort).toEqual({
      role: "Please add a role (at least 2 characters).",
    });
    expect(tooLong).toEqual({
      role: `Role must be ${FIELD_LIMITS.role} characters or fewer.`,
    });
  });

  it("allows an empty company but rejects one over the limit", () => {
    const tooLong = validateFeedbackFields({
      ...validFields,
      company: "a".repeat(FIELD_LIMITS.company + 1),
    });

    expect(validateFeedbackFields({ ...validFields, company: "" })).toEqual({});
    expect(tooLong).toEqual({
      company: `Company must be ${FIELD_LIMITS.company} characters or fewer.`,
    });
  });

  it("validates quote minimum and maximum lengths", () => {
    const tooShort = validateFeedbackFields({
      ...validFields,
      quote: "a".repeat(11),
    });
    const tooLong = validateFeedbackFields({
      ...validFields,
      quote: "a".repeat(FIELD_LIMITS.message + 1),
    });

    expect(tooShort).toEqual({
      quote: "Please write a quote (at least 12 characters).",
    });
    expect(tooLong).toEqual({
      quote: `Quote must be ${FIELD_LIMITS.message} characters or fewer.`,
    });
  });

  it("returns errors for every invalid field at once", () => {
    const errors = validateFeedbackFields({
      name: "A",
      role: "",
      company: "c".repeat(FIELD_LIMITS.company + 1),
      quote: "Too short",
    });

    expect(Object.keys(errors).sort()).toEqual([
      "company",
      "name",
      "quote",
      "role",
    ]);
  });
});