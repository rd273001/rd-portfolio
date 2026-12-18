import { getResumeProjectBank } from "@/lib/ai/resume/masterResumes";
import type {
  MasterResumeDocument,
  MasterResumeVariant,
} from "@/lib/ai/resume/types";
import type {
  ApplicationQaOutput,
  CoverLetterFormat,
  ResumeTailorOutput,
  RoleFocus,
} from "@/lib/ai/schemas/workbench";

import {
  ALLOWED_SCREENSHOT_MIMES,
  MAX_SCREENSHOT_BYTES,
  type AttachmentImage,
  type BulletDecision,
  type EditableCoverLetter,
  type ResumeReviewState,
} from "./types";

/** Maps JD requirement and Q&A evidence classification keys to display pill styles. */
export function classificationBadge(value: string): {
  label: string;
  className: string;
} {
  switch (value) {
    case "directly_demonstrated":
    case "supported":
      return {
        label: value === "supported" ? "Supported" : "Directly demonstrated",
        className: "border-emerald-300 bg-emerald-50 text-emerald-900",
      };
    case "transferable_evidence":
      return {
        label: "Transferable evidence",
        className: "border-sky-300 bg-sky-50 text-sky-900",
      };
    case "present_but_underrepresented":
    case "underrepresented":
      return {
        label: "Underrepresented",
        className: "border-amber-300 bg-amber-50 text-amber-900",
      };
    case "requires_confirmation":
      return {
        label: "Requires confirmation",
        className: "border-amber-300 bg-amber-50 text-amber-900",
      };
    default:
      return {
        label: value === "not_supported" ? "Not supported" : "Not established",
        className: "border-rose-300 bg-rose-50 text-rose-900",
      };
  }
}

/** Builds initial approved bullet decisions from a resume tailoring response. */
export function buildInitialBulletDecisions(
  tailor: ResumeTailorOutput,
): Record<string, BulletDecision> {
  const initialDecisions: Record<string, BulletDecision> = {};
  for (const change of tailor.bulletChanges) {
    initialDecisions[change.targetId] = {
      status: "approved",
      text: change.proposed,
    };
  }
  return initialDecisions;
}

/** Filters model-recommended project IDs against the variant's verified bank and 1-page cap. */
export function resolveRecommendedProjectIds(
  recommendedIds: string[],
  masterVariant: MasterResumeVariant,
  maxProjects: number,
): string[] | null {
  if (recommendedIds.length === 0) {
    return null;
  }
  const projectBank = getResumeProjectBank(masterVariant);
  const validIds = new Set(projectBank.map((p) => p.id));
  const nextIds = recommendedIds
    .filter((id) => validIds.has(id))
    .slice(0, maxProjects);
  return nextIds.length > 0 ? nextIds : null;
}

/** Merges base master resume data with accepted bullet edits, swapped projects, and skill order. */
export function assembleTailoredResume(params: {
  baseMaster: MasterResumeDocument;
  masterVariant: MasterResumeVariant;
  review: ResumeReviewState;
  resumeTailorResult?: ResumeTailorOutput;
}): MasterResumeDocument {
  const { baseMaster, masterVariant, review, resumeTailorResult } = params;
  const {
    summaryDecision,
    customSummary,
    bulletDecisions,
    selectedProjectIds,
    useTailoredSkills,
  } = review;

  const summary =
    summaryDecision === "original"
      ? baseMaster.summary
      : summaryDecision === "custom" && customSummary.trim()
        ? customSummary.trim()
        : (resumeTailorResult?.tailoredSummary ?? baseMaster.summary);

  const resolveBullet = (id: string, fallback: string) => {
    const dec = bulletDecisions[id];
    if (!dec || dec.status === "rejected") {
      return fallback;
    }
    return dec.text;
  };

  const experience = baseMaster.experience.map((exp) => ({
    ...exp,
    bullets: exp.bullets.map((b) => ({
      ...b,
      text: resolveBullet(b.id, b.text),
    })),
  }));

  const projectBank = getResumeProjectBank(masterVariant);
  const projectMap = new Map(projectBank.map((p) => [p.id, p]));
  const maxProjects = baseMaster.projects.length;
  const orderedProjects =
    selectedProjectIds.length > 0
      ? selectedProjectIds
          .map((id) => projectMap.get(id))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .slice(0, maxProjects)
      : baseMaster.projects;

  const projects = orderedProjects.map((proj) => ({
    ...proj,
    bullets: proj.bullets.map((b) => ({
      ...b,
      text: resolveBullet(b.id, b.text),
    })),
  }));

  let skills = baseMaster.skills;
  if (useTailoredSkills && resumeTailorResult?.skillsEmphasis.length) {
    const emphasisByLabel = new Map(
      resumeTailorResult.skillsEmphasis.map((s) => [
        s.label.toLowerCase(),
        s.proposedValue,
      ]),
    );
    skills = baseMaster.skills.map((line) => ({
      ...line,
      value: emphasisByLabel.get(line.label.toLowerCase()) ?? line.value,
    }));
  }

  return {
    ...baseMaster,
    summary,
    experience,
    projects,
    skills,
  };
}

/** Toggles a verified bank project while preserving the 1-page slot count cap. */
export function computeNextSelectedProjectIds(params: {
  projectId: string;
  selectedProjectIds: string[];
  baseMaster: MasterResumeDocument;
}): string[] {
  const { projectId, selectedProjectIds, baseMaster } = params;
  const maxProjects = baseMaster.projects.length;
  const current =
    selectedProjectIds.length > 0
      ? selectedProjectIds
      : baseMaster.projects.map((p) => p.id);

  if (current.includes(projectId)) {
    // Keep at least one project so the resume section never collapses to empty.
    if (current.length <= 1) {
      return current;
    }
    return current.filter((id) => id !== projectId);
  }

  // Replace the last slot when full so swapped archive projects keep a 1-page budget.
  if (current.length >= maxProjects) {
    return [...current.slice(0, maxProjects - 1), projectId];
  }

  return [...current, projectId];
}

/** Formats the editable cover letter as copyable plain text or a formal dated letter. */
export function formatCoverLetterText(params: {
  letter: EditableCoverLetter | null;
  format: CoverLetterFormat;
  companyName: string;
  jobTitle: string;
}): string {
  const { letter, format, companyName, jobTitle } = params;
  if (!letter) {
    return "";
  }

  if (format === "formal_letter") {
    return [
      new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date()),
      "",
      "Hiring Team",
      companyName ? companyName : null,
      letter.subject
        ? `Re: ${letter.subject}`
        : jobTitle
          ? `Re: Application for ${jobTitle}`
          : null,
      "",
      letter.greeting,
      "",
      letter.body,
      "",
      letter.closing,
      letter.signOff,
    ]
      .filter((line) => line !== null)
      .join("\n");
  }

  return [
    letter.greeting,
    "",
    letter.body,
    "",
    letter.closing,
    letter.signOff,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

/** Splits cover letter body text on blank lines into non-empty paragraphs for print layout. */
export function splitCoverLetterParagraphs(body: string): string[] {
  return body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Joins numbered Q&A questions and current editable answers for one-click clipboard copy. */
export function formatQaCopyAllText(
  answers: ApplicationQaOutput["answers"],
  editableQaAnswers: Record<number, string>,
): string {
  return answers
    .map(
      (a, idx) =>
        `${idx + 1}. ${a.question}\n${editableQaAnswers[idx] ?? a.answer}`,
    )
    .join("\n\n");
}

/** Triggers a browser download of the assembled resume LaTeX source with a role/company slug. */
export function downloadLatexFile(
  latex: string,
  companyName: string,
  roleFocus: RoleFocus,
): void {
  const slug = (companyName || roleFocus || "tailored")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const blob = new Blob([latex], { type: "application/x-tex" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ravi-dubey-resume-${slug}.tex`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Validates MIME type/size limits and reads an uploaded or pasted image as raw base64 + DataURL. */
export async function readScreenshotFile(
  file: File,
): Promise<
  | { ok: true; attachment: AttachmentImage }
  | { ok: false; error: string }
> {
  if (!ALLOWED_SCREENSHOT_MIMES.has(file.type)) {
    return {
      ok: false,
      error: "Only PNG, JPEG, or WebP screenshots are supported.",
    };
  }
  if (file.size > MAX_SCREENSHOT_BYTES) {
    return {
      ok: false,
      error: `${file.name} exceeds the 3 MB screenshot limit.`,
    };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  }).catch(() => "");

  if (!dataUrl || !dataUrl.includes(",")) {
    return { ok: false, error: `Could not read ${file.name || "image"}.` };
  }

  const base64 = dataUrl.split(",")[1] ?? "";
  return {
    ok: true,
    attachment: {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name || "screenshot.png",
      mimeType: file.type,
      data: base64,
      previewUrl: dataUrl,
    },
  };
}
