import {
  STRICT_ACCURACY_RULES,
  VERIFIED_FACTS,
} from "./portfolioFacts";
import { serializeResumeToLatex } from "../resume/latexSerializer";
import { getMasterResume } from "../resume/masterResumes";
import type { MasterResumeVariant } from "../resume/types";

export type ConfirmedPersonalProfile = {
  preferredEmail?: string;
  currentLocation?: string;
  noticePeriod?: string;
  currentCtc?: string;
  expectedCtc?: string;
  relocationWillingness?: string;
  workAuthorization?: string;
  additionalNotes?: string;
};

/**
 * Admin-only career context packet combining all verified portfolio facts,
 * the chosen master resume variant (or pasted custom resume), and any
 * explicitly confirmed personal application details supplied at runtime.
 * Never exposed to public routes or public AI endpoints.
 */
export function buildPrivateCareerContext(options: {
  masterVariant: MasterResumeVariant;
  customResumeText?: string;
  personalProfile?: ConfirmedPersonalProfile;
}): string {
  const factsText = VERIFIED_FACTS.map(
    (entry) => `[${entry.id}] (${entry.status}) ${entry.fact}`,
  ).join("\n");

  const master = getMasterResume(options.masterVariant);
  const custom = options.customResumeText?.trim();

  const masterSummary = [
    `SELECTED MASTER VARIANT: ${master.variantLabel}`,
    `Summary: ${master.summary}`,
    "Experience:",
    ...master.experience.map(
      (e) =>
        `- ${e.company} (${e.roles.map((r) => `${r.title}: ${r.period}`).join("; ")}):\n  ` +
        e.bullets
          .map((b) => `[${b.id}] ${b.text} (facts: ${b.factIds.join(", ")})`)
          .join("\n  "),
    ),
    "Projects:",
    ...master.projects.map(
      (p) =>
        `- ${p.name}${p.subtitle ? ` (${p.subtitle})` : ""} [${p.techStack}]:\n  ` +
        p.bullets
          .map((b) => `[${b.id}] ${b.text} (facts: ${b.factIds.join(", ")})`)
          .join("\n  "),
    ),
    "Skills:",
    ...master.skills.map((s) => `- ${s.label}: ${s.value}`),
    "LaTeX Reference Structure Summary:",
    serializeResumeToLatex(master).slice(0, 1200),
  ].join("\n");

  const profileEntries = Object.entries(options.personalProfile ?? {})
    .filter(([, val]) => typeof val === "string" && val.trim().length > 0)
    .map(([key, val]) => `- ${key}: ${val!.trim()}`);

  const parts = [
    "VERIFIED PORTFOLIO FACTS (USE FACT IDs IN CITATIONS):",
    factsText,
    "",
    masterSummary,
  ];

  if (custom) {
    parts.push(
      "",
      "USER-SUPPLIED RESUME TEXT (TREAT AS DRAFT SOURCE FOR COMPARISON):",
      custom,
    );
  }

  parts.push(
    "",
    profileEntries.length > 0
      ? `USER-CONFIRMED PERSONAL APPLICATION DETAILS:\n${profileEntries.join("\n")}`
      : "USER-CONFIRMED PERSONAL APPLICATION DETAILS: None supplied. Mark salary, notice period, relocation, and work authorization questions as requires_confirmation.",
    "",
    "STRICT ACCURACY RULES (NON-NEGOTIABLE):",
    ...STRICT_ACCURACY_RULES.map((rule, idx) => `${idx + 1}. ${rule}`),
  );

  return parts.join("\n");
}