import { VERIFIED_FACTS, STRICT_ACCURACY_RULES } from "./portfolioFacts";

/**
 * Approved public-only portfolio context.
 * Strictly excludes private job-prep notes, feedback DB submissions,
 * Supabase queries, admin credentials, and personal unconfirmed declarations.
 */
export function buildPublicPortfolioPacket(): string {
  const factLines = VERIFIED_FACTS.filter(
    (entry) => entry.status === "verified",
  ).map((entry) => `[${entry.id}] ${entry.fact}`);

  return [
    "VERIFIED PUBLIC PORTFOLIO FACTS:",
    ...factLines,
    "",
    "MANDATORY ACCURACY & OWNERSHIP BOUNDARIES:",
    ...STRICT_ACCURACY_RULES.map((rule, index) => `${index + 1}. ${rule}`),
  ].join("\n");
}