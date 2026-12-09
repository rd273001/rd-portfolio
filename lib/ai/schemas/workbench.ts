import { AI_LIMITS } from "../config";
import type { MasterResumeVariant } from "../resume/types";
import type { ConfirmedPersonalProfile } from "../context/privateCareerContext";

export type WorkbenchTask =
  | "jd_analysis"
  | "resume_tailor"
  | "cover_letter"
  | "application_qa"
  | "outreach"
  | "interview_prep";

export type RoleFocus =
  | "react-native"
  | "nextjs"
  | "frontend"
  | "fullstack"
  | "general";

export type CoverLetterFormat = "plain" | "formal_letter";

export type ImageAttachmentInput = {
  mimeType: string;
  data: string; // base64 without data URL prefix
};

export type WorkbenchRequest = {
  task: WorkbenchTask;
  companyName: string;
  jobTitle: string;
  jobUrl: string;
  roleFocus: RoleFocus;
  masterVariant: MasterResumeVariant;
  coverLetterFormat: CoverLetterFormat;
  jdText: string;
  customResumeText: string;
  applicationQuestions: string;
  applicationInstructions: string;
  userNotes: string;
  personalProfile: ConfirmedPersonalProfile;
  images: ImageAttachmentInput[];
};

const VALID_TASKS = new Set<WorkbenchTask>([
  "jd_analysis",
  "resume_tailor",
  "cover_letter",
  "application_qa",
  "outreach",
  "interview_prep",
]);

const VALID_ROLE_FOCUS = new Set<RoleFocus>([
  "react-native",
  "nextjs",
  "frontend",
  "fullstack",
  "general",
]);

function trimBounded(value: unknown, max: number): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().slice(0, max);
}

function parsePersonalProfile(raw: unknown): ConfirmedPersonalProfile {
  if (!raw || typeof raw !== "object") {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  return {
    preferredEmail: trimBounded(obj.preferredEmail, 160),
    currentLocation: trimBounded(obj.currentLocation, 160),
    noticePeriod: trimBounded(obj.noticePeriod, 120),
    currentCtc: trimBounded(obj.currentCtc, 120),
    expectedCtc: trimBounded(obj.expectedCtc, 120),
    relocationWillingness: trimBounded(obj.relocationWillingness, 120),
    workAuthorization: trimBounded(obj.workAuthorization, 160),
    additionalNotes: trimBounded(obj.additionalNotes, 400),
  };
}

function parseImages(raw: unknown): ImageAttachmentInput[] | null {
  if (raw === undefined || raw === null) {
    return [];
  }
  if (!Array.isArray(raw) || raw.length > AI_LIMITS.maxImages) {
    return null;
  }

  const parsed: ImageAttachmentInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") {
      return null;
    }
    const mimeType = (item as Record<string, unknown>).mimeType;
    const data = (item as Record<string, unknown>).data;
    if (
      typeof mimeType !== "string" ||
      !AI_LIMITS.allowedImageMimeTypes.includes(mimeType)
    ) {
      return null;
    }
    if (typeof data !== "string" || data.length === 0) {
      return null;
    }
    const approxBytes = Math.ceil((data.length * 3) / 4);
    if (approxBytes > AI_LIMITS.maxImageBytes) {
      return null;
    }
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) {
      return null;
    }
    parsed.push({ mimeType, data });
  }

  return parsed;
}

export function parseWorkbenchRequest(
  payload: unknown,
): { ok: true; data: WorkbenchRequest } | { ok: false; error: string } {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }

  const raw = payload as Record<string, unknown>;
  const task = raw.task;
  if (typeof task !== "string" || !VALID_TASKS.has(task as WorkbenchTask)) {
    return { ok: false, error: "Unsupported workbench task." };
  }

  const roleFocus =
    typeof raw.roleFocus === "string" &&
      VALID_ROLE_FOCUS.has(raw.roleFocus as RoleFocus)
      ? (raw.roleFocus as RoleFocus)
      : "general";

  const masterVariant: MasterResumeVariant =
    raw.masterVariant === "web" ? "web" : "mobile";

  const coverLetterFormat: CoverLetterFormat =
    raw.coverLetterFormat === "formal_letter" ? "formal_letter" : "plain";

  const images = parseImages(raw.images);
  if (images === null) {
    return {
      ok: false,
      error: `Attachments must be up to ${AI_LIMITS.maxImages} PNG/JPEG/WebP images under 3 MB each.`,
    };
  }

  const jdText = trimBounded(raw.jdText, AI_LIMITS.maxJdChars);
  const jobUrl = trimBounded(raw.jobUrl, 500);
  const applicationQuestions = trimBounded(
    raw.applicationQuestions,
    AI_LIMITS.maxQuestionsChars,
  );
  const applicationInstructions = trimBounded(
    raw.applicationInstructions,
    AI_LIMITS.maxQuestionsChars,
  );

  if (
    !jdText &&
    !jobUrl &&
    images.length === 0 &&
    !applicationQuestions &&
    !applicationInstructions
  ) {
    return {
      ok: false,
      error:
        "Paste a job description, upload JD screenshots, or add application questions before running analysis.",
    };
  }

  return {
    ok: true,
    data: {
      task: task as WorkbenchTask,
      companyName: trimBounded(raw.companyName, AI_LIMITS.maxShortFieldChars),
      jobTitle: trimBounded(raw.jobTitle, AI_LIMITS.maxShortFieldChars),
      jobUrl,
      roleFocus,
      masterVariant,
      coverLetterFormat,
      jdText,
      customResumeText: trimBounded(
        raw.customResumeText,
        AI_LIMITS.maxResumeChars,
      ),
      applicationQuestions,
      applicationInstructions,
      userNotes: trimBounded(raw.userNotes, AI_LIMITS.maxNotesChars),
      personalProfile: parsePersonalProfile(raw.personalProfile),
      images,
    },
  };
}

export type RequirementClassification =
  | "directly_demonstrated"
  | "transferable_evidence"
  | "present_but_underrepresented"
  | "not_established"
  | "requires_confirmation";

export type JdAnalysisOutput = {
  roleSummary: string;
  requirements: {
    requirement: string;
    classification: RequirementClassification;
    evidenceNote: string;
    factIds: string[];
  }[];
  supportedAtsTerms: string[];
  missingOrGapTerms: {
    term: string;
    status: "not_established" | "underrepresented" | "requires_confirmation";
    guidance: string;
  }[];
  recommendedProjectOrder: {
    projectId: string;
    reason: string;
  }[];
  resumeSectionGuidance: {
    expand: string[];
    shorten: string[];
  };
  risksAndMismatches: string[];
};

export type ResumeTailorOutput = {
  tailoredSummary: string;
  summaryRationale: string;
  bulletChanges: {
    targetId: string;
    section: string;
    original: string;
    proposed: string;
    reason: string;
    factIds: string[];
  }[];
  recommendedProjectIds: string[];
  skillsEmphasis: {
    label: string;
    proposedValue: string;
    reason: string;
  }[];
  unsupportedJdKeywords: string[];
};

export type CoverLetterOutput = {
  subject: string;
  greeting: string;
  paragraphs: string[];
  closing: string;
  signOff: string;
  factIds: string[];
};

export type ApplicationQaOutput = {
  answers: {
    question: string;
    classification: "supported" | "requires_confirmation" | "not_supported";
    charLimit: number | null;
    answer: string;
    note: string;
    factIds: string[];
  }[];
  checklist: {
    item: string;
    category:
    | "document"
    | "link"
    | "question"
    | "constraint"
    | "confirmation"
    | "step";
    required: boolean;
    details: string;
  }[];
};

export type OutreachOutput = {
  recruiterMessage: string;
  referralRequest: string;
  hiringManagerIntro: string;
  shortApplicationEmail: {
    subject: string;
    body: string;
  };
  factIds: string[];
};

export type InterviewPrepOutput = {
  technicalQuestions: {
    question: string;
    category: "jd" | "dfc" | "aptibooster" | "web" | "mobile" | "behavioral";
    whatInterviewerTests: string;
    answerOutline: string[];
    factIds: string[];
  }[];
  honestPreparationGaps: {
    area: string;
    howToHandleHonesty: string;
  }[];
};