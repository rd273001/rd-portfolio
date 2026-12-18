import type { ResolvedEvidence } from "@/lib/ai/context/portfolioFacts";
import type {
  MasterResumeDocument,
  MasterResumeVariant,
} from "@/lib/ai/resume/types";
import type {
  ApplicationQaOutput,
  CoverLetterOutput,
  InterviewPrepOutput,
  JdAnalysisOutput,
  OutreachOutput,
  ResumeTailorOutput,
  RoleFocus,
  WorkbenchTask,
} from "@/lib/ai/schemas/workbench";

export type AttachmentImage = {
  id: string;
  name: string;
  mimeType: string;
  data: string; // raw base64
  previewUrl: string;
};

export type TaskResultEntry<T> = {
  data: T;
  evidence: ResolvedEvidence[];
  warnings: string[];
};

export type TaskResultMap = {
  jd_analysis?: TaskResultEntry<JdAnalysisOutput>;
  resume_tailor?: TaskResultEntry<ResumeTailorOutput>;
  cover_letter?: TaskResultEntry<CoverLetterOutput>;
  application_qa?: TaskResultEntry<ApplicationQaOutput>;
  outreach?: TaskResultEntry<OutreachOutput>;
  interview_prep?: TaskResultEntry<InterviewPrepOutput>;
};

export type WorkbenchErrorState = {
  message: string;
  code?: string;
  retryable?: boolean;
};

export type JobPrepWorkbenchProps = {
  aiConfigured: boolean;
  modelName: string;
  masterResumes: Record<MasterResumeVariant, MasterResumeDocument>;
};

export type PrintTarget = "resume" | "cover-letter" | "interview-prep" | null;

export type SummaryDecision = "original" | "proposed" | "custom";

export type BulletDecisionStatus = "approved" | "rejected" | "edited";

export type BulletDecision = {
  status: BulletDecisionStatus;
  text: string;
};

export type EditableCoverLetter = {
  subject: string;
  greeting: string;
  body: string;
  closing: string;
  signOff: string;
};

export type JobInputState = {
  companyName: string;
  jobTitle: string;
  jobUrl: string;
  roleFocus: RoleFocus;
  masterVariant: MasterResumeVariant;
  jdText: string;
  customResumeText: string;
  applicationQuestions: string;
  applicationInstructions: string;
  userNotes: string;
};

export type ResumeReviewState = {
  summaryDecision: SummaryDecision;
  customSummary: string;
  bulletDecisions: Record<string, BulletDecision>;
  selectedProjectIds: string[];
  useTailoredSkills: boolean;
};

export const PERSONAL_PROFILE_STORAGE_KEY = "rd_admin_job_profile_v1";
export const MAX_SCREENSHOT_COUNT = 4;
export const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024;
export const ALLOWED_SCREENSHOT_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export const ROLE_OPTIONS: { id: RoleFocus; label: string }[] = [
  { id: "react-native", label: "React Native / Mobile" },
  { id: "nextjs", label: "Next.js" },
  { id: "frontend", label: "Frontend / React" },
  { id: "fullstack", label: "Full-Stack" },
  { id: "general", label: "General SWE" },
];

export const TASK_TABS: { id: WorkbenchTask; label: string; cta: string }[] = [
  { id: "jd_analysis", label: "JD Analysis", cta: "Analyze JD" },
  { id: "resume_tailor", label: "Resume", cta: "Tailor Resume" },
  { id: "cover_letter", label: "Cover Letter", cta: "Draft Cover Letter" },
  {
    id: "application_qa",
    label: "Application Q&A",
    cta: "Answer Form & Checklist",
  },
  { id: "outreach", label: "Outreach", cta: "Draft Outreach" },
  {
    id: "interview_prep",
    label: "Interview Prep",
    cta: "Generate Interview Prep",
  },
];
