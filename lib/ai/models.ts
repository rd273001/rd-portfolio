export const DEFAULT_FREE_TIER_MODEL = "gemini-3.8-flash";

/**
 * Approved free-tier-capable candidate identifiers for the Gemini Developer API.
 * Configured via `GEMINI_MODEL` on the server so Ravi can adjust based on the
 * live Rate Limits view in Google AI Studio without touching code.
 * Never auto-falls back to a paid-tier model.
 */
export const FREE_TIER_MODEL_ALLOWLIST = new Set<string>([
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemma-4-31b-it",
  "gemma-4-26b-a4b-it",
]);

export function getConfiguredModel(): string {
  const raw = process.env.GEMINI_MODEL?.trim();
  if (!raw) {
    return DEFAULT_FREE_TIER_MODEL;
  }

  return raw;
}

export function isAllowlistedFreeModel(model: string): boolean {
  return FREE_TIER_MODEL_ALLOWLIST.has(model);
}