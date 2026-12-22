import { MAX_RESUME_PDF_BYTES } from "./constants";

const PDF_HEADER_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // "%PDF-"

/** Returns true when the leading bytes match the standard `%PDF-` file signature. */
export function isPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < PDF_HEADER_MAGIC.length) {
    return false;
  }

  for (let i = 0; i < PDF_HEADER_MAGIC.length; i += 1) {
    if (bytes[i] !== PDF_HEADER_MAGIC[i]) {
      return false;
    }
  }

  return true;
}

/** Validates uploaded resume PDF bytes; returns a user-facing error message or `null`. */
export function validateResumePdfBytes(bytes: Uint8Array): string | null {
  if (bytes.byteLength === 0) {
    return "Select a non-empty PDF file to upload.";
  }

  if (bytes.byteLength > MAX_RESUME_PDF_BYTES) {
    return "Resume PDF must be 4 MB or smaller.";
  }

  if (!isPdfMagicBytes(bytes)) {
    return "File is not a valid PDF document.";
  }

  return null;
}

/** Formats a byte count into a human-readable KB or MB label. */
export function formatByteSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }

  return `${(kb / 1024).toFixed(2)} MB`;
}