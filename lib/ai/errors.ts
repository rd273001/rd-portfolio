export type AiErrorCode =
  | "not_configured"
  | "quota_exceeded"
  | "provider_unavailable"
  | "auth_error"
  | "validation_error"
  | "timeout"
  | "aborted"
  | "stream_interrupted"
  | "internal_error";

export class AiServiceError extends Error {
  readonly code: AiErrorCode;
  readonly status: number;
  readonly retryable: boolean;

  constructor(
    code: AiErrorCode,
    message: string,
    status: number,
    retryable = false,
  ) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

function extractNumericStatus(error: unknown): number | null {
  if (!error || typeof error !== "object") {
    return null;
  }

  const record = error as Record<string, unknown>;
  for (const key of ["status", "statusCode", "code"]) {
    const val = record[key];
    if (typeof val === "number" && val >= 400 && val < 600) {
      return val;
    }
  }

  return null;
}

function extractMessageText(error: unknown): string {
  const parts: string[] = [];
  if (error instanceof Error && error.message) {
    parts.push(error.message);
  } else if (typeof error === "string") {
    parts.push(error);
  }
  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    if (typeof record.message === "string" && record.message) {
      parts.push(record.message);
    }
    if (typeof record.body === "string" && record.body) {
      parts.push(record.body);
    }
  }
  return parts.join(" | ");
}

/**
 * Normalizes SDK / network failures into client-safe responses.
 * Never leaks API keys, stack traces, or raw upstream headers.
 */
export function normalizeAiError(error: unknown): AiServiceError {
  if (error instanceof AiServiceError) {
    return error;
  }

  const status = extractNumericStatus(error);
  const fullText = extractMessageText(error);
  const raw = fullText.toLowerCase();

  console.error("[ai] upstream error", {
    name: error instanceof Error ? error.name : typeof error,
    status,
    detail: fullText.slice(0, 500),
  });

  if (
    error instanceof DOMException &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  ) {
    if (error.name === "TimeoutError" || raw.includes("timed out")) {
      return new AiServiceError(
        "timeout",
        "The AI request timed out. Please try again with a shorter prompt.",
        504,
        true,
      );
    }
    return new AiServiceError(
      "aborted",
      "The request was cancelled.",
      499,
      false,
    );
  }

  if (
    raw.includes("aborted") ||
    raw.includes("cancelled") ||
    raw.includes("canceled")
  ) {
    return new AiServiceError("aborted", "The request was cancelled.", 499, false);
  }

  if (raw.includes("timed out") || raw.includes("timeout")) {
    return new AiServiceError(
      "timeout",
      "The AI request timed out. Please try again.",
      504,
      true,
    );
  }

  if (
    status === 429 ||
    raw.includes("429") ||
    raw.includes("resource_exhausted") ||
    raw.includes("quota") ||
    raw.includes("rate limit")
  ) {
    return new AiServiceError(
      "quota_exceeded",
      "Free-tier Gemini API quota or rate limit was reached. Wait briefly or retry after the daily quota resets.",
      429,
      false,
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    raw.includes("api key") ||
    raw.includes("api_key_invalid") ||
    raw.includes("invalid_api_key") ||
    raw.includes("key expired") ||
    raw.includes("permission_denied") ||
    raw.includes("unauthenticated")
  ) {
    return new AiServiceError(
      "auth_error",
      "Gemini API credentials could not be verified on the server.",
      502,
      false,
    );
  }

  if (
    status === 503 ||
    status === 502 ||
    status === 500 ||
    raw.includes("unavailable") ||
    raw.includes("overloaded")
  ) {
    return new AiServiceError(
      "provider_unavailable",
      "The Gemini free-tier service is temporarily unavailable. Please try again shortly.",
      503,
      true,
    );
  }

  if (status === 400 || raw.includes("invalid_argument")) {
    return new AiServiceError(
      "validation_error",
      "The request could not be processed. Try shortening the text or reducing attached images.",
      400,
      false,
    );
  }

  return new AiServiceError(
    "internal_error",
    "Something went wrong while generating the response. Please try again.",
    500,
    false,
  );
}