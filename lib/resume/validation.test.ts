/**
 * Unit tests for resume PDF validation and byte formatting.
 * Verifies pure binary/string rules with no browser, React, or Supabase calls.
 */
import { describe, expect, it } from "vitest";

import { MAX_RESUME_PDF_BYTES } from "./constants";
import {
  formatByteSize,
  isPdfMagicBytes,
  validateResumePdfBytes,
} from "./validation";

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // ASCII "%PDF-"

/** Builds a byte array starting with the standard PDF signature. */
function makePdfBytes(totalLength: number): Uint8Array {
  const bytes = new Uint8Array(totalLength);
  bytes.set(PDF_MAGIC, 0);
  return bytes;
}

describe("isPdfMagicBytes", () => {
  it("returns true for bytes starting with %PDF-", () => {
    // Arrange
    const bytes = makePdfBytes(15);

    // Act
    const result = isPdfMagicBytes(bytes);

    // Assert
    expect(result).toBe(true);
  });

  it("returns false for fewer than 5 bytes", () => {
    const truncated = new Uint8Array([0x25, 0x50, 0x44, 0x46]);

    expect(isPdfMagicBytes(truncated)).toBe(false);
  });

  it("returns false for a PNG header", () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]);

    expect(isPdfMagicBytes(pngHeader)).toBe(false);
  });

  it("returns false for an empty array", () => {
    expect(isPdfMagicBytes(new Uint8Array())).toBe(false);
  });
});

describe("validateResumePdfBytes", () => {
  it("rejects an empty file", () => {
    const error = validateResumePdfBytes(new Uint8Array());

    expect(error).toBe("Select a non-empty PDF file to upload.");
  });

  it("rejects a valid PDF one byte over the 4 MB limit", () => {
    // Testing limit + 1 catches off-by-one bugs like using `>=` vs `>`.
    const oversized = makePdfBytes(MAX_RESUME_PDF_BYTES + 1);

    expect(validateResumePdfBytes(oversized)).toBe(
      "Resume PDF must be 4 MB or smaller.",
    );
  });

  it("accepts a valid PDF at exactly the 4 MB boundary", () => {
    const exactLimit = makePdfBytes(MAX_RESUME_PDF_BYTES);

    expect(validateResumePdfBytes(exactLimit)).toBeNull();
  });

  it("rejects non-PDF bytes even when the size is valid", () => {
    const fakePdf = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);

    expect(validateResumePdfBytes(fakePdf)).toBe(
      "File is not a valid PDF document.",
    );
  });

  it("returns null for a small valid PDF", () => {
    expect(validateResumePdfBytes(makePdfBytes(1024))).toBeNull();
  });
});

describe("formatByteSize", () => {
  it.each([
    [0, "0 B"],
    [1023, "1023 B"],
    [1024, "1.0 KB"],
    [122030, "119.2 KB"],
    [1048576, "1.00 MB"],
    [4194304, "4.00 MB"],
  ])("formats %i bytes as %s", (bytes, expected) => {
    expect(formatByteSize(bytes)).toBe(expected);
  });
});