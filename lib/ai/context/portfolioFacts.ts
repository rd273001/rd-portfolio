import { achievements } from "@/content/achievements";
import { certifications } from "@/content/certifications";
import { education } from "@/content/education";
import { experience } from "@/content/experience";
import { metrics } from "@/content/metrics";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { skills } from "@/content/skills";
import type { ProjectId, VerificationStatus } from "@/content/types";

export type VerifiedFact = {
  id: string;
  fact: string;
  source: string;
  status: VerificationStatus;
  project?: ProjectId;
  /** Approved site route or hash anchor resolved server-side (never AI-invented). */
  evidencePath: string;
  evidenceLabel: string;
};

export const STRICT_ACCURACY_RULES = [
  "DFC downloads: always say '10K+ downloads', NEVER '10K+ users'. Listed on Google Play as Dnyandeep Foundation Centre (do not brand as 'DFC App').",
  "DFC Zoom DFM: 161 MB Zoom Meeting SDK ships as an on-demand Android Dynamic Feature Module, excluded from the 15.9 MB base install.",
  "DFC delivery reduction: previous production with Zoom in base was 177 MB → 15.9 MB base today (161.1 MB less on initial install). NEVER describe this as simple compression.",
  "DFC bundle optimization (separate from Zoom DFM): R8/ProGuard/App Bundle work reduced base bundle from 21.02 MB to 15.9 MB (5.12 MB / 24.36%).",
  "DFC startup: Firebase Performance p90 on production Android improved from ~894 ms to 794 ms (~100 ms / 11.2% faster) via lazy-loaded navigators and startup refactors.",
  "DFC JS heap: ~5 MB lower at Home idle was measured in internal profiling, NOT live production heap telemetry.",
  "DFC crash rate: 0.1% current user-perceived crash rate on Google Play production (10.36% lower than the pre-revamp baseline).",
  "DFC Crashlytics logger: contextual logger for fatal & non-fatal exceptions (stack trace, API URL, component context, selective axios interceptors). Do NOT invent a debugging-effort percentage.",
  "AptiBooster downloads: 1K+ downloads on Google Play. Substantially built from scratch.",
  "AptiBooster analysis UX: the mobile app integrates APIs and renders backend-generated analysis/report content (insight callouts, Analytics suggestions, Profile downloadable reports). Do NOT claim ownership of the backend AI/analysis-generation pipeline.",
  "AptiBooster test client: the live test client is the single source of truth for timed-attempt telemetry (revisits, option changes, countdown timer).",
  "AptiBooster constrained-device metrics: Flashlight JS CPU (29.1% → 2.8%), spikes ≥70% (17.4% → 0%), and dumpsys Total PSS (~336 MB → ~228 MB, ~108 MB lower) are controlled lab measurements on a constrained device, NOT production telemetry. Do NOT claim the Home cold-start fix caused the 23.7 MB → 20.4 MB release-size reduction.",
  "AptiBooster MMKV persist: TanStack Query official MMKV persist client with throttled writes and selective dehydrate (Home, profile, analytics summaries persist; large test/analysis payloads stay in memory only).",
  "Inkyst: voluntary / independent frontend contribution to selected production pages from Figma (React, TypeScript, Ant Design, SCSS). Do NOT claim product ownership or founding.",
  "IKIOR: Software Engineer Intern (May 2023 – Nov 2023). Mobile Wellness/Period-tracker React Native work from Figma. Do NOT claim later product redesigns.",
  "Certificate Generator: personal full-stack MERN learning project (400+ pending requests, 466+ generated certificates, pdf-lib + Google Drive API), NOT company employment.",
  "Portfolio (ravidubey.in): personal engineering project built with Next.js App Router, TypeScript, Tailwind CSS, GSAP, R3F, Auth.js, Supabase, Resend, and AI-assisted workflows (Cursor & Antigravity). Never describe it as employer/client work. Never mix Lighthouse/GLB metrics with DFC/AptiBooster production metrics.",
  "Never invent technologies, years of experience, metrics, dates, salary, notice period, work authorization, or company relationships not explicitly supplied or verified.",
] as const;

const APPROVED_EVIDENCE_BY_PROJECT: Record<
  ProjectId,
  { path: string; label: string }
> = {
  "dfc-app": { path: "/work/dfc-app", label: "DFC case study" },
  aptibooster: { path: "/work/aptibooster", label: "AptiBooster case study" },
  inkyst: { path: "/work#inkyst", label: "Inkyst in archive" },
  ikior: { path: "/#experience", label: "IKIOR experience" },
  "certificate-generator": {
    path: "/work#certificate-generator",
    label: "Certificate Generator in archive",
  },
  portfolio: { path: "/work#portfolio", label: "Portfolio in archive" },
  jobdekho: { path: "/work#jobdekho", label: "JobDekho in archive" },
  quizapp: { path: "/work#quizapp", label: "QuizApp in archive" },
  "cnapp-dashboard": {
    path: "/work#cnapp-dashboard",
    label: "CNAPP Dashboard in archive",
  },
  "distance-calculator": {
    path: "/work#distance-calculator",
    label: "Distance Calculator in archive",
  },
  "movies-app": { path: "/work#movies-app", label: "MoviesApp in archive" },
  "food-order": { path: "/work#food-order", label: "FoodOrder in archive" },
  "cached-image-gallery": {
    path: "/work#cached-image-gallery",
    label: "Cached Image Gallery in archive",
  },
  "rent-pe-car": { path: "/work#rent-pe-car", label: "RentPeCar in archive" },
};

function buildVerifiedFacts(): VerifiedFact[] {
  const facts: VerifiedFact[] = [];

  for (const metric of metrics) {
    if (metric.status !== "verified") {
      continue;
    }
    const evidence = metric.project
      ? APPROVED_EVIDENCE_BY_PROJECT[metric.project]
      : { path: "/#impact", label: "Measured impact" };
    const rangeParts = [
      metric.previous && metric.current
        ? `${metric.previous} -> ${metric.current}`
        : null,
      metric.reduction ? `reduction: ${metric.reduction}` : null,
      metric.percentage ? `${metric.percentage}` : null,
      metric.note ?? null,
    ].filter(Boolean);

    facts.push({
      id: `metric:${metric.id}`,
      fact: `${metric.label}: ${metric.value}${rangeParts.length > 0 ? ` (${rangeParts.join("; ")})` : ""}`,
      source: "content/metrics.ts",
      status: "verified",
      project: metric.project,
      evidencePath: evidence.path,
      evidenceLabel: evidence.label,
    });
  }

  for (const exp of experience) {
    facts.push({
      id: `exp:${exp.id}`,
      fact: `${exp.role} at ${exp.company} (${exp.start} - ${exp.end}): ${exp.summary} Highlights: ${exp.highlights.join(" | ")} Stack: ${exp.technologies.join(", ")}.`,
      source: "content/experience.ts",
      status:
        exp.startStatus === "verified" && exp.endStatus === "verified"
          ? "verified"
          : "placeholder",
      project: exp.projectIds[0],
      evidencePath: "/#experience",
      evidenceLabel: `${exp.company} (${exp.role})`,
    });
  }

  for (const proj of projects) {
    const evidence = APPROVED_EVIDENCE_BY_PROJECT[proj.id];
    facts.push({
      id: `project:${proj.id}`,
      fact: `${proj.name} [${proj.kind}, ${proj.year ?? ""}]: ${proj.summary} Role: ${proj.role}. Highlights: ${proj.highlights.join(" | ")} Tech: ${proj.technologies.join(", ")}.`,
      source: "content/projects.ts",
      status: "verified",
      project: proj.id,
      evidencePath: evidence.path,
      evidenceLabel: evidence.label,
    });
  }

  for (const ach of achievements) {
    if (ach.status !== "verified") {
      continue;
    }
    const linkedMetric = ach.metricId
      ? metrics.find((m) => m.id === ach.metricId)
      : undefined;
    const evidence = linkedMetric?.project
      ? APPROVED_EVIDENCE_BY_PROJECT[linkedMetric.project]
      : { path: "/#impact", label: "Measured impact" };

    facts.push({
      id: `achievement:${ach.id}`,
      fact: `${ach.title}: ${ach.description}`,
      source: "content/achievements.ts",
      status: "verified",
      project: linkedMetric?.project,
      evidencePath: evidence.path,
      evidenceLabel: evidence.label,
    });
  }

  for (const group of skills) {
    facts.push({
      id: `skills:${group.id}`,
      fact: `Skills (${group.label}): ${group.items.join(", ")}.`,
      source: "content/skills.ts",
      status: "verified",
      evidencePath: "/#skills",
      evidenceLabel: `${group.label} skills`,
    });
  }

  for (const edu of education) {
    if (edu.status !== "verified") {
      continue;
    }
    facts.push({
      id: `edu:${edu.id}`,
      fact: `${edu.credential} from ${edu.institution} (${edu.start} - ${edu.end}).`,
      source: "content/education.ts",
      status: "verified",
      evidencePath: "/#education",
      evidenceLabel: edu.institution,
    });
  }

  for (const cert of certifications) {
    if (cert.status !== "verified") {
      continue;
    }
    facts.push({
      id: `cert:${cert.id}`,
      fact: `Certification: ${cert.name} issued by ${cert.issuer} (${cert.year}).`,
      source: "content/certifications.ts",
      status: "verified",
      evidencePath: "/#education",
      evidenceLabel: cert.name,
    });
  }

  facts.push({
    id: "profile:core",
    fact: `${profile.name} — ${profile.identity}. ${profile.positioning} Most recent role: ${profile.currentTitle} at ${profile.employer} (Apr 2025 - Oct 2026 per experience history). Summary: ${profile.summary}`,
    source: "content/profile.ts",
    status: "verified",
    evidencePath: "/#about",
    evidenceLabel: "About Ravi Dubey",
  });

  return facts;
}

export const VERIFIED_FACTS: VerifiedFact[] = buildVerifiedFacts();

const FACT_BY_ID = new Map(VERIFIED_FACTS.map((fact) => [fact.id, fact]));

export type ResolvedEvidence = {
  id: string;
  label: string;
  path: string;
  source: string;
};

/**
 * Resolves model-cited fact IDs against the verified server registry.
 * Drops unknown or fabricated IDs so URLs/evidence links can never be invented.
 */
export function resolveEvidenceLinks(factIds: string[]): ResolvedEvidence[] {
  const seenIds = new Set<string>();
  const seenTargets = new Set<string>();
  const resolved: ResolvedEvidence[] = [];

  for (const rawId of factIds) {
    const id = rawId.trim();
    if (!id || seenIds.has(id)) {
      continue;
    }
    const found = FACT_BY_ID.get(id);
    if (!found) {
      continue;
    }
    seenIds.add(id);

    const targetKey = `${found.evidencePath}::${found.evidenceLabel}`;
    if (seenTargets.has(targetKey)) {
      continue;
    }
    seenTargets.add(targetKey);

    resolved.push({
      id: found.id,
      label: found.evidenceLabel,
      path: found.evidencePath,
      source: found.source,
    });
  }

  return resolved;
}