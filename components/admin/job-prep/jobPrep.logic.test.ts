/**
 * Unit tests for Job-Prep Workbench pure helpers.
 * Uses real `getMasterResume("web")` fixtures and `vi.useFakeTimers()` so
 * formal cover-letter dates stay deterministic across machines and time zones.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  getMasterResume,
  getResumeProjectBank,
} from "@/lib/ai/resume/masterResumes";
import type { ResumeTailorOutput } from "@/lib/ai/schemas/workbench";

import {
  assembleTailoredResume,
  buildInitialBulletDecisions,
  classificationBadge,
  computeNextSelectedProjectIds,
  formatCoverLetterText,
  formatQaCopyAllText,
  resolveRecommendedProjectIds,
  splitCoverLetterParagraphs,
} from "./jobPrep.logic";
import type { EditableCoverLetter, ResumeReviewState } from "./types";

afterEach(() => {
  vi.useRealTimers();
});

const baseMaster = getMasterResume("web");
const projectBank = getResumeProjectBank("web");
const firstExperienceBullet = baseMaster.experience[0].bullets[0];
const firstSkillLine = baseMaster.skills[0];

const sampleTailor: ResumeTailorOutput = {
  tailoredSummary: "Tailored summary focused on Next.js performance.",
  summaryRationale: "Matches JD requirements.",
  bulletChanges: [
    {
      targetId: firstExperienceBullet.id,
      section: "Experience",
      original: firstExperienceBullet.text,
      proposed: "Updated bullet text with verified impact.",
      reason: "Highlights frontend delivery.",
      factIds: firstExperienceBullet.factIds,
    },
  ],
  recommendedProjectIds: [projectBank[0].id],
  skillsEmphasis: [
    {
      label: firstSkillLine.label.toUpperCase(),
      proposedValue: "TypeScript, Next.js, React",
      reason: "Matches JD keyword order.",
    },
  ],
  unsupportedJdKeywords: [],
};

const baseReview: ResumeReviewState = {
  summaryDecision: "original",
  customSummary: "",
  bulletDecisions: {},
  selectedProjectIds: [],
  useTailoredSkills: false,
};

const sampleLetter: EditableCoverLetter = {
  subject: "Frontend Engineer Application",
  greeting: "Hi Hiring Team,",
  body: "First paragraph.\n\nSecond paragraph.",
  closing: "Best regards,",
  signOff: "Ravi Dubey",
};

describe("classificationBadge", () => {
  it.each([
    ["directly_demonstrated", "Directly demonstrated"],
    ["supported", "Supported"],
    ["transferable_evidence", "Transferable evidence"],
    ["present_but_underrepresented", "Underrepresented"],
    ["underrepresented", "Underrepresented"],
    ["requires_confirmation", "Requires confirmation"],
    ["not_supported", "Not supported"],
    ["unknown_key", "Not established"],
  ])("maps %j to label %j", (input, expectedLabel) => {
    expect(classificationBadge(input).label).toBe(expectedLabel);
  });
});

describe("buildInitialBulletDecisions", () => {
  it("marks every proposed bullet change as approved", () => {
    const decisions = buildInitialBulletDecisions(sampleTailor);

    expect(decisions).toEqual({
      [firstExperienceBullet.id]: {
        status: "approved",
        text: "Updated bullet text with verified impact.",
      },
    });
  });
});

describe("resolveRecommendedProjectIds", () => {
  it("returns null for empty or completely invalid recommendation lists", () => {
    expect(resolveRecommendedProjectIds([], "web", 2)).toBeNull();
    expect(
      resolveRecommendedProjectIds(["does-not-exist"], "web", 2),
    ).toBeNull();
  });

  it("filters out unknown IDs and caps the result to maxProjects", () => {
    const ids = projectBank.slice(0, 3).map((p) => p.id);

    const resolved = resolveRecommendedProjectIds(
      ["invalid-id", ...ids],
      "web",
      2,
    );

    expect(resolved).toEqual(ids.slice(0, 2));
  });
});

describe("assembleTailoredResume", () => {
  it("resolves summaryDecision across original, custom, and proposed modes", () => {
    const original = assembleTailoredResume({
      baseMaster,
      masterVariant: "web",
      review: { ...baseReview, summaryDecision: "original" },
      resumeTailorResult: sampleTailor,
    });
    const custom = assembleTailoredResume({
      baseMaster,
      masterVariant: "web",
      review: {
        ...baseReview,
        summaryDecision: "custom",
        customSummary: "  Custom engineer summary.  ",
      },
      resumeTailorResult: sampleTailor,
    });
    const proposed = assembleTailoredResume({
      baseMaster,
      masterVariant: "web",
      review: { ...baseReview, summaryDecision: "proposed" },
      resumeTailorResult: sampleTailor,
    });

    expect(original.summary).toBe(baseMaster.summary);
    expect(custom.summary).toBe("Custom engineer summary.");
    expect(proposed.summary).toBe(sampleTailor.tailoredSummary);
  });

  it("applies approved bullet text and falls back to original when rejected", () => {
    const approved = assembleTailoredResume({
      baseMaster,
      masterVariant: "web",
      review: {
        ...baseReview,
        bulletDecisions: {
          [firstExperienceBullet.id]: {
            status: "approved",
            text: "Approved override text.",
          },
        },
      },
    });
    const rejected = assembleTailoredResume({
      baseMaster,
      masterVariant: "web",
      review: {
        ...baseReview,
        bulletDecisions: {
          [firstExperienceBullet.id]: {
            status: "rejected",
            text: "Should be ignored.",
          },
        },
      },
    });

    expect(approved.experience[0].bullets[0].text).toBe(
      "Approved override text.",
    );
    expect(rejected.experience[0].bullets[0].text).toBe(
      firstExperienceBullet.text,
    );
  });

  it("swaps selected projects within the 1-page slot cap", () => {
    const maxProjects = baseMaster.projects.length;
    const requestedIds = projectBank.map((p) => p.id).reverse();

    const tailored = assembleTailoredResume({
      baseMaster,
      masterVariant: "web",
      review: { ...baseReview, selectedProjectIds: requestedIds },
    });

    expect(tailored.projects).toHaveLength(maxProjects);
    expect(tailored.projects.map((p) => p.id)).toEqual(
      requestedIds.slice(0, maxProjects),
    );
  });

  it("replaces matching skill lines case-insensitively only when useTailoredSkills is true", () => {
    const disabled = assembleTailoredResume({
      baseMaster,
      masterVariant: "web",
      review: { ...baseReview, useTailoredSkills: false },
      resumeTailorResult: sampleTailor,
    });
    const enabled = assembleTailoredResume({
      baseMaster,
      masterVariant: "web",
      review: { ...baseReview, useTailoredSkills: true },
      resumeTailorResult: sampleTailor,
    });

    expect(disabled.skills[0].value).toBe(firstSkillLine.value);
    expect(enabled.skills[0].value).toBe("TypeScript, Next.js, React");
  });
});

describe("computeNextSelectedProjectIds", () => {
  const defaultIds = baseMaster.projects.map((p) => p.id);
  const extraProjectId = projectBank.find(
    (p) => !defaultIds.includes(p.id),
  )?.id;

  it("removes a selected project when more than one remains", () => {
    const next = computeNextSelectedProjectIds({
      projectId: defaultIds[0],
      selectedProjectIds: defaultIds,
      baseMaster,
    });

    expect(next).toEqual(defaultIds.slice(1));
  });

  it("refuses to remove the last remaining project", () => {
    const next = computeNextSelectedProjectIds({
      projectId: defaultIds[0],
      selectedProjectIds: [defaultIds[0]],
      baseMaster,
    });

    expect(next).toEqual([defaultIds[0]]);
  });

  it("appends when below capacity and replaces the last slot when full", () => {
    expect(extraProjectId).toBeDefined();

    const appended = computeNextSelectedProjectIds({
      projectId: extraProjectId!,
      selectedProjectIds: [defaultIds[0]],
      baseMaster,
    });
    const replaced = computeNextSelectedProjectIds({
      projectId: extraProjectId!,
      selectedProjectIds: defaultIds,
      baseMaster,
    });

    expect(appended).toEqual([defaultIds[0], extraProjectId!]);
    expect(replaced).toEqual([
      ...defaultIds.slice(0, defaultIds.length - 1),
      extraProjectId!,
    ]);
  });
});

describe("formatCoverLetterText", () => {
  it("returns an empty string when letter is null", () => {
    expect(
      formatCoverLetterText({
        letter: null,
        format: "plain",
        companyName: "Acme",
        jobTitle: "Frontend Engineer",
      }),
    ).toBe("");
  });

  it("formats plain cover letters without date or header block", () => {
    expect(
      formatCoverLetterText({
        letter: sampleLetter,
        format: "plain",
        companyName: "Acme",
        jobTitle: "Frontend Engineer",
      }),
    ).toBe(
      "Hi Hiring Team,\n\nFirst paragraph.\n\nSecond paragraph.\n\nBest regards,\nRavi Dubey",
    );
  });

  it("formats formal letters with a deterministic date, company, and subject fallback", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-26T12:00:00Z"));

    const withSubject = formatCoverLetterText({
      letter: sampleLetter,
      format: "formal_letter",
      companyName: "Acme Corp",
      jobTitle: "Frontend Engineer",
    });
    const withJobFallback = formatCoverLetterText({
      letter: { ...sampleLetter, subject: "" },
      format: "formal_letter",
      companyName: "Acme Corp",
      jobTitle: "Next.js Engineer",
    });

    expect(withSubject).toContain("December 26, 2026");
    expect(withSubject).toContain("Acme Corp");
    expect(withSubject).toContain("Re: Frontend Engineer Application");
    expect(withJobFallback).toContain("Re: Application for Next.js Engineer");
  });
});

describe("splitCoverLetterParagraphs", () => {
  it("splits on blank lines, trims whitespace, and drops empty blocks", () => {
    expect(
      splitCoverLetterParagraphs("  One  \n\n\n  Two\ncontinued  \n\n   "),
    ).toEqual(["One", "Two\ncontinued"]);
  });
});

describe("formatQaCopyAllText", () => {
  it("numbers answers and prefers editable overrides when present", () => {
    const answers = [
      {
        question: "Years of experience?",
        classification: "supported" as const,
        charLimit: null,
        answer: "2+ years.",
        note: "",
        factIds: [],
      },
      {
        question: "Notice period?",
        classification: "requires_confirmation" as const,
        charLimit: null,
        answer: "Default notice answer.",
        note: "",
        factIds: [],
      },
    ];

    expect(formatQaCopyAllText(answers, { 1: "Immediate joiner." })).toBe(
      "1. Years of experience?\n2+ years.\n\n2. Notice period?\nImmediate joiner.",
    );
  });
});