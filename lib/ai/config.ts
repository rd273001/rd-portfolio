export const AI_LIMITS = {
  /** Max characters accepted for pasted job descriptions. */
  maxJdChars: 14_000,
  /** Max characters accepted for pasted custom resume text. */
  maxResumeChars: 12_000,
  /** Max characters for application instructions / form questions. */
  maxQuestionsChars: 6_000,
  /** Max characters for target role / company / extra notes. */
  maxShortFieldChars: 300,
  maxNotesChars: 3_000,
  /** Max images per workbench analysis request (e.g. JD/form screenshots). */
  maxImages: 4,
  /** Max decoded image payload size per file (bytes). */
  maxImageBytes: 3 * 1024 * 1024,
  /** Allowed image MIME types supported by Gemini Developer API. */
  allowedImageMimeTypes: [
    "image/png",
    "image/jpeg",
    "image/webp",
  ] as readonly string[],
  /** Request timeout applied to upstream Gemini calls (final/single attempt). */
  requestTimeoutMs: 45_000,
  /** Shorter per-attempt timeout when free-tier fallback models remain. */
  primaryAttemptTimeoutMs: 14_000,
  /** Output token caps per feature to protect free-tier TPM/RPD budgets. */
  maxOutputTokensAdmin: 4_096,
  maxOutputTokensPublic: 2_048,
  /** Public assistant input & rate-limit bounds. */
  maxPublicQuestionChars: 500,
  maxPublicHistoryTurns: 4,
  publicRateLimitMax: 12,
  publicRateLimitWindowMs: 10 * 60 * 1000,
  publicDailyCap: 400,
  publicDailyWindowMs: 24 * 60 * 60 * 1000,
} as const;

export function getGeminiApiKey(): string | null {
  const value = process.env.GEMINI_API_KEY?.trim();
  return value && value.length > 0 ? value : null;
}

export function isAiConfigured(): boolean {
  return getGeminiApiKey() !== null;
}