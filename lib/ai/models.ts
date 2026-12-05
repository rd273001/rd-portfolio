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

/**
 * Ordered free-tier Gemini models used for automatic failover when the primary
 * model is overloaded (503), rate-limited (429), or slow to respond.
 * Strictly free-tier — never includes paid-only models.
 */
export const FREE_TIER_FALLBACK_ORDER = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
] as const;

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

export function getFreeTierModelChain(primaryModel: string): string[] {
  const index = FREE_TIER_FALLBACK_ORDER.indexOf(
    primaryModel as (typeof FREE_TIER_FALLBACK_ORDER)[number],
  );
  const fallbacks =
    index >= 0
      ? FREE_TIER_FALLBACK_ORDER.slice(index + 1)
      : FREE_TIER_FALLBACK_ORDER;

  const chain: string[] = [primaryModel];
  for (const candidate of fallbacks) {
    if (!chain.includes(candidate)) {
      chain.push(candidate);
    }
  }
  return chain;
}