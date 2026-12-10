"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
} from "react";

import {
  AccordionCard,
  Button,
  CheckIcon,
  CopyIcon,
  LoadingSpinner,
} from "@/components/primitives";
import { CustomSelect } from "@/components/forms/CustomSelect";
import type { ResolvedEvidence } from "@/lib/ai/context/portfolioFacts";
import type { ConfirmedPersonalProfile } from "@/lib/ai/context/privateCareerContext";
import { serializeResumeToLatex } from "@/lib/ai/resume/latexSerializer";
import {
  estimateResumeBudget,
  getResumeProjectBank,
} from "@/lib/ai/resume/masterResumes";
import type {
  MasterResumeDocument,
  MasterResumeVariant,
} from "@/lib/ai/resume/types";
import type {
  ApplicationQaOutput,
  CoverLetterFormat,
  CoverLetterOutput,
  InterviewPrepOutput,
  JdAnalysisOutput,
  OutreachOutput,
  ResumeTailorOutput,
  RoleFocus,
  WorkbenchTask,
} from "@/lib/ai/schemas/workbench";
import { cn } from "@/lib/cn";

import {
  CoverLetterPrintSurface,
  InterviewPrepPrintSurface,
  ResumeAtsPreview,
} from "./ResumeAtsPreview";

type AttachmentImage = {
  id: string;
  name: string;
  mimeType: string;
  data: string; // raw base64
  previewUrl: string;
};

type TaskResultMap = {
  jd_analysis?: { data: JdAnalysisOutput; evidence: ResolvedEvidence[]; warnings: string[] };
  resume_tailor?: { data: ResumeTailorOutput; evidence: ResolvedEvidence[]; warnings: string[] };
  cover_letter?: { data: CoverLetterOutput; evidence: ResolvedEvidence[]; warnings: string[] };
  application_qa?: { data: ApplicationQaOutput; evidence: ResolvedEvidence[]; warnings: string[] };
  outreach?: { data: OutreachOutput; evidence: ResolvedEvidence[]; warnings: string[] };
  interview_prep?: { data: InterviewPrepOutput; evidence: ResolvedEvidence[]; warnings: string[] };
};

type JobPrepWorkbenchProps = {
  aiConfigured: boolean;
  modelName: string;
  masterResumes: Record<MasterResumeVariant, MasterResumeDocument>;
};

const PERSONAL_PROFILE_STORAGE_KEY = "rd_admin_job_profile_v1";

const ROLE_OPTIONS: { id: RoleFocus; label: string }[] = [
  { id: "react-native", label: "React Native / Mobile" },
  { id: "nextjs", label: "Next.js" },
  { id: "frontend", label: "Frontend / React" },
  { id: "fullstack", label: "Full-Stack" },
  { id: "general", label: "General SWE" },
];

const TASK_TABS: { id: WorkbenchTask; label: string; cta: string }[] = [
  { id: "jd_analysis", label: "JD Analysis", cta: "Analyze JD" },
  { id: "resume_tailor", label: "Resume", cta: "Tailor Resume" },
  { id: "cover_letter", label: "Cover Letter", cta: "Draft Cover Letter" },
  { id: "application_qa", label: "Application Q&A", cta: "Answer Form & Checklist" },
  { id: "outreach", label: "Outreach", cta: "Draft Outreach" },
  { id: "interview_prep", label: "Interview Prep", cta: "Generate Interview Prep" },
];

const inputClass =
  "mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/70 transition-[border-color] duration-150 focus:border-foreground/55 focus:outline-none";

function RoundedTextarea({
  className,
  wrapperClassName,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  wrapperClassName?: string;
}) {
  return (
    <div
      className={cn(
        "mt-1.5 overflow-clip rounded-xl border border-border bg-background transition-[border-color] duration-150 focus-within:border-foreground/55",
        wrapperClassName,
      )}
    >
      <textarea
        {...props}
        className={cn(
          "block w-full resize-y border-0 bg-transparent px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/70 focus:outline-none",
          className,
        )}
      />
    </div>
  );
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:border-foreground/30 active:scale-[0.98]"
    >
      {copied ? (
        <>
          <CheckIcon className="size-3.5" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <CopyIcon className="size-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

function EvidenceBadges({ evidence }: { evidence: ResolvedEvidence[] }) {
  if (evidence.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
        Verified sources:
      </span>
      {evidence.map((item) => (
        <Link
          key={item.id}
          href={item.path}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-full border border-border bg-background px-2.5 py-0.5 text-xs text-muted transition hover:border-foreground/30 hover:text-foreground"
          title={`${item.id} (${item.source})`}
        >
          {item.label} ↗
        </Link>
      ))}
    </div>
  );
}

function classificationBadge(value: string) {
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

export function JobPrepWorkbench({
  aiConfigured,
  modelName,
  masterResumes,
}: JobPrepWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTask>("jd_analysis");
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [roleFocus, setRoleFocus] = useState<RoleFocus>("react-native");
  const [masterVariant, setMasterVariant] = useState<MasterResumeVariant>("mobile");
  const [jdText, setJdText] = useState("");
  const [customResumeText, setCustomResumeText] = useState("");
  const [applicationQuestions, setApplicationQuestions] = useState("");
  const [applicationInstructions, setApplicationInstructions] = useState("");
  const [userNotes, setUserNotes] = useState("");
  const [images, setImages] = useState<AttachmentImage[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);

  const [personalProfile, setPersonalProfile] =
    useState<ConfirmedPersonalProfile>(() => {
      if (typeof window === "undefined") {
        return {};
      }
      try {
        const saved = window.localStorage.getItem(PERSONAL_PROFILE_STORAGE_KEY);
        return saved ? (JSON.parse(saved) as ConfirmedPersonalProfile) : {};
      } catch {
        return {};
      }
    });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PERSONAL_PROFILE_STORAGE_KEY,
        JSON.stringify(personalProfile),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [personalProfile]);

  const [results, setResults] = useState<TaskResultMap>({});
  const [loadingTask, setLoadingTask] = useState<WorkbenchTask | null>(null);
  const [errorState, setErrorState] = useState<{
    message: string;
    code?: string;
    retryable?: boolean;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const pasteZoneRef = useRef<HTMLDivElement | null>(null);
  const [isPasteZoneFocused, setIsPasteZoneFocused] = useState(false);

  useEffect(() => {
    function handleDocumentMouseDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (
        pasteZoneRef.current &&
        target &&
        !pasteZoneRef.current.contains(target)
      ) {
        if (pasteZoneRef.current.contains(document.activeElement)) {
          pasteZoneRef.current.blur();
        }
        setIsPasteZoneFocused(false);
      }
    }

    document.addEventListener("mousedown", handleDocumentMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleDocumentMouseDown);
    };
  }, []);

  const [showQuestionsAccordion, setShowQuestionsAccordion] = useState(false);
  const [showCustomDetailsAccordion, setShowCustomDetailsAccordion] =
    useState(false);

  // Resume review state
  const [summaryDecision, setSummaryDecision] = useState<
    "original" | "proposed" | "custom"
  >("proposed");
  const [customSummary, setCustomSummary] = useState("");
  const [bulletDecisions, setBulletDecisions] = useState<
    Record<string, { status: "approved" | "rejected" | "edited"; text: string }>
  >({});
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>(
    () => masterResumes.mobile.projects.map((p) => p.id),
  );
  const [useTailoredSkills, setUseTailoredSkills] = useState(true);

  // Editable cover letter state
  const [coverLetterFormat, setCoverLetterFormat] =
    useState<CoverLetterFormat>("plain");
  const [generatedCoverLetterFormat, setGeneratedCoverLetterFormat] =
    useState<CoverLetterFormat | null>(null);
  const [editableCoverLetter, setEditableCoverLetter] = useState<{
    subject: string;
    greeting: string;
    body: string;
    closing: string;
    signOff: string;
  } | null>(null);

  // Editable Q&A answers + checklist ticks
  const [editableQaAnswers, setEditableQaAnswers] = useState<
    Record<number, string>
  >({});
  const [checkedChecklist, setCheckedChecklist] = useState<
    Record<number, boolean>
  >({});

  // Print target ("resume" | "cover-letter" | "interview-prep" | null)
  const [printTarget, setPrintTarget] = useState<
    "resume" | "cover-letter" | "interview-prep" | null
  >(null);

  useEffect(() => {
    if (!printTarget) {
      return;
    }
    const timer = setTimeout(() => {
      window.print();
    }, 60);
    const cleanup = () => setPrintTarget(null);
    window.addEventListener("afterprint", cleanup, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("afterprint", cleanup);
    };
  }, [printTarget]);

  function handleMasterVariantChange(next: MasterResumeVariant) {
    setMasterVariant(next);
    setSelectedProjectIds(masterResumes[next].projects.map((p) => p.id));
    setBulletDecisions({});
    setSummaryDecision("proposed");
  }

  async function addImageFiles(files: FileList | File[]) {
    setImageError(null);
    const list = Array.from(files);
    const allowed = new Set(["image/png", "image/jpeg", "image/webp"]);

    for (const file of list) {
      if (images.length >= 4) {
        setImageError("Maximum 4 screenshot attachments per request.");
        break;
      }
      if (!allowed.has(file.type)) {
        setImageError("Only PNG, JPEG, or WebP screenshots are supported.");
        continue;
      }
      if (file.size > 3 * 1024 * 1024) {
        setImageError(`${file.name} exceeds the 3 MB screenshot limit.`);
        continue;
      }

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("Could not read image."));
        reader.readAsDataURL(file);
      }).catch(() => "");

      if (!dataUrl || !dataUrl.includes(",")) {
        continue;
      }

      const base64 = dataUrl.split(",")[1] ?? "";
      setImages((prev) => {
        if (prev.length >= 4) {
          return prev;
        }
        return [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name || "screenshot.png",
            mimeType: file.type,
            data: base64,
            previewUrl: dataUrl,
          },
        ];
      });
    }
  }

  function handlePasteImages(event: ClipboardEvent<HTMLDivElement>) {
    if (
      !pasteZoneRef.current ||
      !pasteZoneRef.current.contains(document.activeElement)
    ) {
      return;
    }
    const items = event.clipboardData?.items;
    if (!items) {
      return;
    }
    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          imageFiles.push(file);
        }
      }
    }
    if (imageFiles.length > 0) {
      event.preventDefault();
      void addImageFiles(imageFiles);
    }
  }

  function handleCancelRequest() {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoadingTask(null);
  }

  async function runTask(task: WorkbenchTask) {
    setErrorState(null);
    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;
    setLoadingTask(task);
    setActiveTab(task);

    try {
      const response = await fetch("/api/admin/job-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          task,
          companyName,
          jobTitle,
          jobUrl,
          roleFocus,
          masterVariant,
          coverLetterFormat,
          jdText,
          customResumeText,
          applicationQuestions,
          applicationInstructions,
          userNotes,
          personalProfile,
          images: images.map((img) => ({
            mimeType: img.mimeType,
            data: img.data,
          })),
        }),
      });

      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        code?: string;
        retryable?: boolean;
        warnings?: string[];
        evidence?: ResolvedEvidence[];
        result?: unknown;
      };

      if (!response.ok || !body.ok) {
        setErrorState({
          message: body.error ?? "Request failed.",
          code: body.code,
          retryable: body.retryable,
        });
        return;
      }

      const warnings = body.warnings ?? [];
      const evidence = body.evidence ?? [];

      setResults((prev) => ({
        ...prev,
        [task]: {
          data: body.result,
          evidence,
          warnings,
        },
      }));

      if (task === "resume_tailor") {
        const tailor = body.result as ResumeTailorOutput;
        setCustomSummary(tailor.tailoredSummary);
        setSummaryDecision("proposed");
        const initialDecisions: Record<
          string,
          { status: "approved" | "rejected" | "edited"; text: string }
        > = {};
        for (const change of tailor.bulletChanges) {
          initialDecisions[change.targetId] = {
            status: "approved",
            text: change.proposed,
          };
        }
        setBulletDecisions(initialDecisions);
        if (tailor.recommendedProjectIds.length > 0) {
          const projectBank = getResumeProjectBank(masterVariant);
          const validIds = new Set(projectBank.map((p) => p.id));
          const maxProjects = masterResumes[masterVariant].projects.length;
          const nextIds = tailor.recommendedProjectIds
            .filter((id) => validIds.has(id))
            .slice(0, maxProjects);
          if (nextIds.length > 0) {
            setSelectedProjectIds(nextIds);
          }
        }
      }

      if (task === "cover_letter") {
        const cl = body.result as CoverLetterOutput;
        setGeneratedCoverLetterFormat(coverLetterFormat);
        setEditableCoverLetter({
          subject: cl.subject,
          greeting: cl.greeting,
          body: cl.paragraphs.join("\n\n"),
          closing: cl.closing,
          signOff: cl.signOff,
        });
      }

      if (task === "application_qa") {
        const qa = body.result as ApplicationQaOutput;
        const map: Record<number, string> = {};
        qa.answers.forEach((item, idx) => {
          map[idx] = item.answer;
        });
        setEditableQaAnswers(map);
        setCheckedChecklist({});
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setErrorState({ message: "Generation cancelled.", code: "aborted" });
      } else {
        setErrorState({
          message: "Network error while contacting the workbench API.",
        });
      }
    } finally {
      setLoadingTask(null);
      abortRef.current = null;
    }
  }

  const baseMaster = masterResumes[masterVariant];
  const resumeTailorResult = results.resume_tailor?.data;

  const assembledResume = useMemo<MasterResumeDocument>(() => {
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
        value:
          emphasisByLabel.get(line.label.toLowerCase()) ?? line.value,
      }));
    }

    return {
      ...baseMaster,
      summary,
      experience,
      projects,
      skills,
    };
  }, [
    baseMaster,
    masterVariant,
    summaryDecision,
    customSummary,
    resumeTailorResult,
    bulletDecisions,
    selectedProjectIds,
    useTailoredSkills,
  ]);

  const projectBank = useMemo(
    () => getResumeProjectBank(masterVariant),
    [masterVariant],
  );

  const resumeBudget = useMemo(
    () => estimateResumeBudget(assembledResume, baseMaster),
    [assembledResume, baseMaster],
  );

  function toggleProjectInResume(projectId: string) {
    const maxProjects = baseMaster.projects.length;
    const current =
      selectedProjectIds.length > 0
        ? selectedProjectIds
        : baseMaster.projects.map((p) => p.id);

    if (current.includes(projectId)) {
      if (current.length <= 1) {
        return;
      }
      setSelectedProjectIds(current.filter((id) => id !== projectId));
      return;
    }

    if (current.length >= maxProjects) {
      setSelectedProjectIds([...current.slice(0, maxProjects - 1), projectId]);
      return;
    }

    setSelectedProjectIds([...current, projectId]);
  }

  const assembledLatex = useMemo(
    () => serializeResumeToLatex(assembledResume),
    [assembledResume],
  );

  function downloadLatex() {
    const slug = (companyName || roleFocus || "tailored")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const blob = new Blob([assembledLatex], { type: "application/x-tex" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ravi-dubey-resume-${slug}.tex`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const fullCoverLetterText = editableCoverLetter
    ? coverLetterFormat === "formal_letter"
      ? [
        new Intl.DateTimeFormat("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        }).format(new Date()),
        "",
        "Hiring Team",
        companyName ? companyName : null,
        editableCoverLetter.subject
          ? `Re: ${editableCoverLetter.subject}`
          : jobTitle
            ? `Re: Application for ${jobTitle}`
            : null,
        "",
        editableCoverLetter.greeting,
        "",
        editableCoverLetter.body,
        "",
        editableCoverLetter.closing,
        editableCoverLetter.signOff,
      ]
        .filter((line) => line !== null)
        .join("\n")
      : [
        editableCoverLetter.greeting,
        "",
        editableCoverLetter.body,
        "",
        editableCoverLetter.closing,
        editableCoverLetter.signOff,
      ]
        .filter((line) => line !== null)
        .join("\n")
    : "";

  const currentTabConfig = TASK_TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="mt-8 space-y-8 print:mt-0">
      {!aiConfigured ? (
        <div
          data-print-hidden
          role="status"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <p className="font-medium">
            Gemini API key is not configured in this environment yet.
          </p>
          <p className="mt-1 text-amber-900">
            Create a free-tier key at Google AI Studio and add{" "}
            <code className="font-mono text-xs">GEMINI_API_KEY</code> (with{" "}
            <code className="font-mono text-xs">GEMINI_MODEL={modelName}</code>)
            to <code className="font-mono text-xs">.env.local</code>. Your
            1-page master resume preview and LaTeX/PDF export already work
            offline below.
          </p>
        </div>
      ) : null}

      {/* Application Input Panel */}
      <div
        data-print-hidden
        className="rounded-3xl border border-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
              1 · Target application context
            </p>
            <p className="mt-1 text-xs text-muted">
              Model: <code className="font-mono">{modelName}</code> (free tier,
              stateless) · Never overwrites master resume files.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(["mobile", "web"] as MasterResumeVariant[]).map((variant) => (
              <button
                key={variant}
                type="button"
                onClick={() => handleMasterVariantChange(variant)}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition",
                  masterVariant === variant
                    ? "bg-foreground text-background"
                    : "border border-border bg-background text-muted hover:text-foreground",
                )}
              >
                {variant === "mobile"
                  ? "Master: Mobile / RN"
                  : "Master: Web / Next.js"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-medium text-muted">
            Company Name
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Infosys, Quixta"
              className={inputClass}
            />
          </label>
          <label className="block text-xs font-medium text-muted">
            Job Title
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. React Native Developer"
              className={inputClass}
            />
          </label>
          <div className="block text-xs font-medium text-muted">
            <span className="block">Role Focus</span>
            <CustomSelect
              id="workbench-role-focus"
              tone="light"
              value={roleFocus}
              onChange={(val) => setRoleFocus(val as RoleFocus)}
              options={ROLE_OPTIONS}
              placeholder="Select role focus..."
              triggerClassName="mt-1.5 min-h-0 px-3.5 py-2.5 text-sm leading-5 border-border bg-background hover:border-[#a3a3a3] focus:border-foreground/40 focus:bg-background focus:ring-2 focus:ring-foreground/15"
            />
          </div>
          <label className="block text-xs font-medium text-muted">
            Job URL (optional)
            <input
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </label>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-medium text-muted">
            Job Description (paste complete JD text — or add screenshots below)
            <RoundedTextarea
              rows={5}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste full job description, responsibilities, required skills, and experience criteria..."
            />
          </label>
        </div>

        {/* Screenshot Upload / Paste */}
        <div
          ref={pasteZoneRef}
          tabIndex={0}
          onFocus={() => setIsPasteZoneFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsPasteZoneFocused(false);
            }
          }}
          onPaste={handlePasteImages}
          className={cn(
            "mt-4 rounded-2xl border border-dashed bg-background p-4 transition-all focus:outline-none",
            isPasteZoneFocused
              ? "border-foreground/50 ring-2 ring-foreground/10"
              : "border-border",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-foreground">
                Screenshots of JD, instructions, or application forms (up to 4)
              </p>
              <p className="text-xs text-muted">
                Upload PNG/JPEG/WebP (max 3 MB each) or click this box and press
                Ctrl+V.
              </p>
            </div>
            <label className="cursor-pointer rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground transition hover:border-foreground/30">
              Add screenshots
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files) {
                    void addImageFiles(e.target.files);
                    e.target.value = "";
                  }
                }}
              />
            </label>
          </div>

          {imageError ? (
            <p className="mt-2 text-xs font-medium text-red-600">
              {imageError}
            </p>
          ) : null}

          {images.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-3">
              {images.map((img) => (
                <li
                  key={img.id}
                  className="relative flex items-center gap-2 rounded-xl border border-border bg-surface p-2 pr-7"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.previewUrl}
                    alt={img.name}
                    className="size-10 rounded-lg object-cover"
                  />
                  <span className="max-w-36 truncate text-xs text-muted">
                    {img.name}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${img.name}`}
                    onClick={() => {
                      setImages((prev) => prev.filter((item) => item.id !== img.id));
                      setImageError(null);
                    }}
                    className="absolute top-1.5 right-1.5 cursor-pointer rounded px-1 text-xs text-muted hover:text-foreground"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* Optional Collapsible Inputs */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 items-start">
          {/* Card 1: Application Questions & Instructions */}
          <AccordionCard
            open={showQuestionsAccordion}
            onToggle={() => setShowQuestionsAccordion((prev) => !prev)}
            title="Application Questions & Instructions"
            subtitle="For form questions, word limits & requirements"
            icon={
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            }
            badge={
              applicationQuestions.trim() || applicationInstructions.trim() ? (
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  Configured
                </span>
              ) : null
            }
          >
            <div className="space-y-3">
              <label className="block text-xs text-muted">
                Application Questions (include character limits if any)
                <RoundedTextarea
                  rows={4}
                  value={applicationQuestions}
                  onChange={(e) => setApplicationQuestions(e.target.value)}
                  placeholder="1. Why do you want to join? (Max 300 chars)&#10;2. Describe a production app you built."
                />
              </label>
              <label className="block text-xs text-muted">
                Application Instructions / Required Documents
                <RoundedTextarea
                  rows={3}
                  value={applicationInstructions}
                  onChange={(e) => setApplicationInstructions(e.target.value)}
                  placeholder="Attach updated resume, cover letter PDF, latest compensation letter..."
                />
              </label>
            </div>
          </AccordionCard>

          {/* Card 2: Custom Resume Override, Notes & Confirmed Personal Details */}
          <AccordionCard
            open={showCustomDetailsAccordion}
            onToggle={() => setShowCustomDetailsAccordion((prev) => !prev)}
            title="Custom Resume Override & Personal Notes"
            subtitle="LaTeX drafts, referral context, CTC & notice period"
            icon={
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="4" y1="21" x2="4" y2="14" />
                <line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" />
                <line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" />
                <line x1="9" y1="8" x2="15" y2="8" />
                <line x1="17" y1="16" x2="23" y2="16" />
              </svg>
            }
            badge={
              customResumeText.trim() ||
              userNotes.trim() ||
              personalProfile.noticePeriod ||
              personalProfile.expectedCtc ? (
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  Configured
                </span>
              ) : null
            }
          >
            <div className="space-y-3">
              <label className="block text-xs text-muted">
                Optional Custom Resume Text / LaTeX snippet (to compare)
                <RoundedTextarea
                  rows={3}
                  value={customResumeText}
                  onChange={(e) => setCustomResumeText(e.target.value)}
                  placeholder="Optional: paste text from another resume draft to compare against the JD..."
                />
              </label>
              <label className="block text-xs text-muted">
                Tailoring Instructions &amp; Context (project swaps, focus, referral)
                <RoundedTextarea
                  rows={2}
                  value={userNotes}
                  onChange={(e) => setUserNotes(e.target.value)}
                  placeholder="Optional: e.g. Swap RentPeCar in for Certificate Generator; emphasize Next.js + Supabase..."
                />
              </label>
              <div className="grid grid-cols-2 gap-2 border-t border-border/70 pt-3">
                <input
                  type="text"
                  value={personalProfile.noticePeriod ?? ""}
                  onChange={(e) =>
                    setPersonalProfile((p) => ({
                      ...p,
                      noticePeriod: e.target.value,
                    }))
                  }
                  placeholder="Confirmed notice period"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={personalProfile.expectedCtc ?? ""}
                  onChange={(e) =>
                    setPersonalProfile((p) => ({
                      ...p,
                      expectedCtc: e.target.value,
                    }))
                  }
                  placeholder="Confirmed expected CTC"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={personalProfile.currentLocation ?? ""}
                  onChange={(e) =>
                    setPersonalProfile((p) => ({
                      ...p,
                      currentLocation: e.target.value,
                    }))
                  }
                  placeholder="Current location"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={personalProfile.relocationWillingness ?? ""}
                  onChange={(e) =>
                    setPersonalProfile((p) => ({
                      ...p,
                      relocationWillingness: e.target.value,
                    }))
                  }
                  placeholder="Relocation preference"
                  className={inputClass}
                />
              </div>
              <p className="text-[11px] text-muted">
                Saved only in your browser&apos;s localStorage and sent only
                with your admin requests.
              </p>
            </div>
          </AccordionCard>
        </div>
      </div>

      {/* Deliverable Tabs & On-Demand Trigger */}
      <div data-print-hidden className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Workbench deliverables"
            className="flex flex-wrap gap-2"
          >
            {TASK_TABS.map((tab) => {
              const hasResult = Boolean(results[tab.id]);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition sm:text-sm",
                    activeTab === tab.id
                      ? "bg-foreground text-background"
                      : "border border-border bg-surface text-muted hover:text-foreground",
                  )}
                >
                  <span>{tab.label}</span>
                  {hasResult ? (
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        activeTab === tab.id
                          ? "bg-emerald-400"
                          : "bg-emerald-600",
                      )}
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {loadingTask ? (
              <Button
                variant="secondary"
                onClick={handleCancelRequest}
                className="px-4 py-2 text-xs"
              >
                Cancel
              </Button>
            ) : null}
            <Button
              onClick={() => void runTask(activeTab)}
              disabled={loadingTask !== null}
              className="gap-2 px-5 py-2 text-xs sm:text-sm"
            >
              {loadingTask === activeTab ? (
                <>
                  <LoadingSpinner className="size-3.5" />
                  <span>Generating…</span>
                </>
              ) : (
                <span>
                  {results[activeTab]
                    ? `Regenerate ${currentTabConfig.label}`
                    : currentTabConfig.cta}
                </span>
              )}
            </Button>
          </div>
        </div>

        {errorState ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950"
          >
            <p className="font-medium">{errorState.message}</p>
            {errorState.code === "quota_exceeded" ? (
              <p className="mt-1 text-xs text-rose-900">
                Free-tier protection: automatic retries are disabled on 429
                quota errors. Wait a minute or retry after your AI Studio daily
                quota resets.
              </p>
            ) : null}
          </div>
        ) : null}

        {results[activeTab]?.warnings.length ? (
          <div
            role="status"
            className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
          >
            {results[activeTab]!.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
          </div>
        ) : null}
      </div>

      {/* Tab 1: JD Analysis */}
      {activeTab === "jd_analysis" ? (
        <div data-print-hidden className="space-y-5">
          {!results.jd_analysis ? (
            <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
              Click <strong>Analyze JD</strong> to classify every requirement
              against your verified portfolio facts without inventing skills or
              fake ATS scores.
            </div>
          ) : (
            (() => {
              const data = results.jd_analysis.data;
              return (
                <div className="space-y-5">
                  <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                    <h3 className="text-base font-semibold tracking-tight">
                      Role Summary
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {data.roleSummary}
                    </p>
                    <EvidenceBadges evidence={results.jd_analysis.evidence} />
                  </div>

                  <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                    <h3 className="text-base font-semibold tracking-tight">
                      Requirement Mapping
                    </h3>
                    <ul className="mt-4 space-y-3">
                      {data.requirements.map((item, idx) => {
                        const badge = classificationBadge(item.classification);
                        return (
                          <li
                            key={idx}
                            className="rounded-2xl border border-border bg-background p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <p className="text-sm font-medium text-foreground">
                                {item.requirement}
                              </p>
                              <span
                                className={cn(
                                  "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                                  badge.className,
                                )}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <p className="mt-2 text-xs leading-5 text-muted">
                              {item.evidenceNote}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="grid gap-5 lg:grid-cols-2">
                    <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                      <h3 className="text-base font-semibold tracking-tight">
                        Supported ATS Terms (Verified)
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {data.supportedAtsTerms.map((term) => (
                          <span
                            key={term}
                            className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground"
                          >
                            {term}
                          </span>
                        ))}
                      </div>
                      <h4 className="mt-5 text-sm font-semibold">
                        Section Guidance
                      </h4>
                      <p className="mt-2 text-xs text-muted">
                        <strong>Expand:</strong>{" "}
                        {data.resumeSectionGuidance.expand.join(" · ") || "—"}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        <strong>Shorten:</strong>{" "}
                        {data.resumeSectionGuidance.shorten.join(" · ") || "—"}
                      </p>
                    </div>

                    <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                      <h3 className="text-base font-semibold tracking-tight">
                        Missing / Gap Terms & Risks
                      </h3>
                      <ul className="mt-3 space-y-2.5">
                        {data.missingOrGapTerms.map((gap, i) => (
                          <li
                            key={i}
                            className="rounded-xl border border-border bg-background p-3 text-xs"
                          >
                            <p className="font-semibold text-foreground">
                              {gap.term}{" "}
                              <span className="font-normal text-muted">
                                ({gap.status.replace(/_/g, " ")})
                              </span>
                            </p>
                            <p className="mt-1 text-muted">{gap.guidance}</p>
                          </li>
                        ))}
                      </ul>
                      {data.risksAndMismatches.length > 0 ? (
                        <ul className="mt-4 list-disc space-y-1 pl-4 text-xs text-muted">
                          {data.risksAndMismatches.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      ) : null}

      {/* Tab 2: Resume Tailoring + Live 1-Page ATS Preview & Export */}
      {activeTab === "resume_tailor" ? (
        <div className="space-y-6">
          <div data-print-hidden className="space-y-5">
            {resumeTailorResult ? (
              <div className="space-y-5">
                {resumeTailorResult.unsupportedJdKeywords.length > 0 ? (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                    <strong>Unsupported JD keywords (excluded for accuracy):</strong>{" "}
                    {resumeTailorResult.unsupportedJdKeywords.join(", ")}
                  </div>
                ) : null}

                {/* Summary Diff */}
                <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold">Summary Review</h3>
                    <div className="flex gap-2 text-xs">
                      {(["proposed", "original", "custom"] as const).map(
                        (mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setSummaryDecision(mode)}
                            className={cn(
                              "cursor-pointer rounded-full px-3 py-1 capitalize",
                              summaryDecision === mode
                                ? "bg-foreground text-background"
                                : "border border-border bg-background text-muted",
                            )}
                          >
                            {mode}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    {resumeTailorResult.summaryRationale}
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-border bg-background p-3 text-xs text-muted">
                      <p className="font-mono text-[10px] uppercase">Original</p>
                      <p className="mt-1">{baseMaster.summary}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3 text-xs text-foreground">
                      <p className="font-mono text-[10px] uppercase text-muted">
                        Proposed / Editable
                      </p>
                      <RoundedTextarea
                        rows={4}
                        value={customSummary}
                        onChange={(e) => {
                          setCustomSummary(e.target.value);
                          setSummaryDecision("custom");
                        }}
                        wrapperClassName="mt-1 rounded-lg bg-surface"
                        className="p-2 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Bullet-by-Bullet Review */}
                <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                  <h3 className="text-base font-semibold">
                    Bullet Revisions (Approve / Edit / Reject)
                  </h3>
                  <ul className="mt-4 space-y-4">
                    {resumeTailorResult.bulletChanges.map((change) => {
                      const dec = bulletDecisions[change.targetId] ?? {
                        status: "approved",
                        text: change.proposed,
                      };
                      return (
                        <li
                          key={change.targetId}
                          className="rounded-2xl border border-border bg-background p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[11px] uppercase text-muted">
                              {change.section} · {change.targetId}
                            </span>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setBulletDecisions((prev) => ({
                                    ...prev,
                                    [change.targetId]: {
                                      status: "approved",
                                      text: change.proposed,
                                    },
                                  }))
                                }
                                className={cn(
                                  "cursor-pointer rounded-full px-2.5 py-0.5 text-[11px]",
                                  dec.status === "approved"
                                    ? "bg-emerald-700 text-white"
                                    : "border border-border bg-surface text-muted",
                                )}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setBulletDecisions((prev) => ({
                                    ...prev,
                                    [change.targetId]: {
                                      status: "rejected",
                                      text: change.original,
                                    },
                                  }))
                                }
                                className={cn(
                                  "cursor-pointer rounded-full px-2.5 py-0.5 text-[11px]",
                                  dec.status === "rejected"
                                    ? "bg-rose-700 text-white"
                                    : "border border-border bg-surface text-muted",
                                )}
                              >
                                Keep Original
                              </button>
                            </div>
                          </div>
                          <p className="mt-2 text-muted line-through">
                            {change.original}
                          </p>
                          <RoundedTextarea
                            rows={2}
                            value={dec.text}
                            onChange={(e) =>
                              setBulletDecisions((prev) => ({
                                ...prev,
                                [change.targetId]: {
                                  status: "edited",
                                  text: e.target.value,
                                },
                              }))
                            }
                            wrapperClassName="mt-2 rounded-lg bg-surface"
                            className="p-2 text-xs"
                          />
                          <p className="mt-1.5 text-muted">
                            <strong>Why:</strong> {change.reason}{" "}
                            {change.factIds.length > 0 ? (
                              <span className="font-mono text-[10px]">
                                [{change.factIds.join(", ")}]
                              </span>
                            ) : null}
                          </p>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Project Toggle + Skills Toggle */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-medium text-foreground">
                        Included projects:
                      </span>
                      {baseMaster.projects.map((proj) => {
                        const checked = selectedProjectIds.includes(proj.id);
                        return (
                          <label
                            key={proj.id}
                            className="inline-flex cursor-pointer items-center gap-1.5"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedProjectIds((prev) =>
                                  checked
                                    ? prev.filter((id) => id !== proj.id)
                                    : [...prev, proj.id],
                                )
                              }
                            />
                            <span>{proj.name}</span>
                          </label>
                        );
                      })}
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={useTailoredSkills}
                        onChange={(e) => setUseTailoredSkills(e.target.checked)}
                      />
                      <span>Use tailored skills ordering</span>
                    </label>
                  </div>

                  {results.resume_tailor?.evidence ? (
                    <EvidenceBadges evidence={results.resume_tailor.evidence} />
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-border bg-surface p-5 text-sm text-muted">
                Showing your canonical{" "}
                <strong>{baseMaster.variantLabel}</strong> below. Click{" "}
                <strong>Tailor Resume</strong> above to generate JD-specific
                revisions and diff controls.
              </div>
            )}

            {/* Project Swap & 1-Page Guardrail */}
            <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Projects included ({resumeBudget.projectCount} /{" "}
                    {resumeBudget.maxProjects} max for 1 page)
                  </p>
                  <p className="text-[11px] text-muted">
                    Select any verified portfolio project; selecting a new one
                    when full replaces the last slot to preserve 1 page.
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${
                    resumeBudget.overBudget
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {resumeBudget.overBudget
                    ? `Long (${resumeBudget.totalChars} vs ${resumeBudget.baselineChars} chars)`
                    : `Within 1-page budget (${resumeBudget.totalChars} / ${resumeBudget.baselineChars} chars)`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {projectBank.map((proj) => {
                  const active = assembledResume.projects.some(
                    (p) => p.id === proj.id,
                  );
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => toggleProjectInResume(proj.id)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-background text-muted hover:border-foreground/30 hover:text-foreground"
                      }`}
                    >
                      {active ? `✓ ${proj.name}` : proj.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Export Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
              <p className="text-xs text-muted">
                1-page ATS preview (master files remain untouched).
              </p>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={assembledLatex} label="Copy LaTeX (.tex)" />
                <button
                  type="button"
                  onClick={downloadLatex}
                  className="cursor-pointer rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-foreground/30"
                >
                  Download .tex
                </button>
                <Button
                  onClick={() => setPrintTarget("resume")}
                  className="px-4 py-1.5 text-xs"
                >
                  Export 1-Page ATS PDF
                </Button>
              </div>
            </div>
          </div>

          <ResumeAtsPreview
            resume={assembledResume}
            activePrintTarget={printTarget}
          />
        </div>
      ) : null}

      {/* Tab 3: Cover Letter */}
      {activeTab === "cover_letter" ? (
        <div className="space-y-5">
          <div data-print-hidden className="space-y-4">
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-xs">
              <input
                type="checkbox"
                checked={coverLetterFormat === "formal_letter"}
                onChange={(e) =>
                  setCoverLetterFormat(
                    e.target.checked ? "formal_letter" : "plain",
                  )
                }
                className="mt-0.5 size-4 rounded border-border accent-foreground"
              />
              <span>
                <span className="font-semibold text-foreground">
                  Format as 1-page formal PDF / Doc letter
                </span>
                <span className="mt-0.5 block text-muted">
                  Uses formal 1-page business-letter structure (date, recipient
                  block, Re: line, 3 structured paragraphs) instead of plain
                  application-form text.
                </span>
              </span>
            </label>

            {!editableCoverLetter ? (
              <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
                Click <strong>Draft Cover Letter</strong> to generate an
                editable, verified{" "}
                {coverLetterFormat === "formal_letter"
                  ? "formal letter for PDF / Doc attachment"
                  : "plain-text cover letter"}{" "}
                grounded in selected project evidence. PDF export is triggered
                only when you click it.
              </div>
            ) : (
              <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold">
                      {coverLetterFormat === "formal_letter"
                        ? "Formal Cover Letter Draft (PDF / Doc Format)"
                        : "Cover Letter Draft (Editable Plain Text)"}
                    </h3>
                    {generatedCoverLetterFormat !== null &&
                    generatedCoverLetterFormat !== coverLetterFormat ? (
                      <p className="mt-0.5 text-xs text-muted">
                        Layout switched — click{" "}
                        <button
                          type="button"
                          disabled={loadingTask !== null}
                          onClick={() => void runTask("cover_letter")}
                          className="cursor-pointer font-medium text-foreground underline underline-offset-2 hover:opacity-80 disabled:opacity-50"
                        >
                          Regenerate in{" "}
                          {coverLetterFormat === "formal_letter"
                            ? "Formal Letter"
                            : "Email / Form"}{" "}
                          tone
                        </button>{" "}
                        to rewrite the prose too.
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <CopyButton
                      text={fullCoverLetterText}
                      label="Copy Cover Letter"
                    />
                    <Button
                      variant="secondary"
                      onClick={() => setPrintTarget("cover-letter")}
                      className="px-3.5 py-1.5 text-xs"
                    >
                      Export Cover Letter PDF
                    </Button>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <label className="block text-xs font-medium text-muted">
                    {coverLetterFormat === "formal_letter"
                      ? "Reference Line (Re:)"
                      : "Subject Line"}
                    <input
                      type="text"
                      value={editableCoverLetter.subject}
                      onChange={(e) =>
                        setEditableCoverLetter((prev) =>
                          prev ? { ...prev, subject: e.target.value } : prev,
                        )
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-xs font-medium text-muted">
                    Greeting
                    <input
                      type="text"
                      value={editableCoverLetter.greeting}
                      onChange={(e) =>
                        setEditableCoverLetter((prev) =>
                          prev ? { ...prev, greeting: e.target.value } : prev,
                        )
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-xs font-medium text-muted">
                    Body
                    <RoundedTextarea
                      rows={9}
                      value={editableCoverLetter.body}
                      onChange={(e) =>
                        setEditableCoverLetter((prev) =>
                          prev ? { ...prev, body: e.target.value } : prev,
                        )
                      }
                    />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-medium text-muted">
                      Closing
                      <input
                        type="text"
                        value={editableCoverLetter.closing}
                        onChange={(e) =>
                          setEditableCoverLetter((prev) =>
                            prev ? { ...prev, closing: e.target.value } : prev,
                          )
                        }
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-xs font-medium text-muted">
                      Sign-off
                      <input
                        type="text"
                        value={editableCoverLetter.signOff}
                        onChange={(e) =>
                          setEditableCoverLetter((prev) =>
                            prev ? { ...prev, signOff: e.target.value } : prev,
                          )
                        }
                        className={inputClass}
                      />
                    </label>
                  </div>
                </div>

                {results.cover_letter?.evidence ? (
                  <EvidenceBadges evidence={results.cover_letter.evidence} />
                ) : null}
              </div>
            )}
          </div>

          {editableCoverLetter ? (
            <CoverLetterPrintSurface
              header={baseMaster.header}
              letter={{
                subject: editableCoverLetter.subject,
                greeting: editableCoverLetter.greeting,
                paragraphs: editableCoverLetter.body
                  .split(/\n{2,}/)
                  .map((p) => p.trim())
                  .filter(Boolean),
                closing: editableCoverLetter.closing,
                signOff: editableCoverLetter.signOff,
                factIds: results.cover_letter?.data.factIds ?? [],
              }}
              format={coverLetterFormat}
              companyName={companyName}
              jobTitle={jobTitle}
              active={printTarget === "cover-letter"}
            />
          ) : null}
        </div>
      ) : null}

      {/* Tab 4: Application Q&A & Checklist */}
      {activeTab === "application_qa" ? (
        <div data-print-hidden className="space-y-5">
          {!results.application_qa ? (
            <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
              Add form questions or screenshots under{" "}
              <strong>Target application context</strong> and click{" "}
              <strong>Answer Form &amp; Checklist</strong>. Questions keep their
              exact order and respect stated character limits.
            </div>
          ) : (
            (() => {
              const qa = results.application_qa.data;
              const copyAll = qa.answers
                .map(
                  (a, idx) =>
                    `${idx + 1}. ${a.question}\n${editableQaAnswers[idx] ?? a.answer}`,
                )
                .join("\n\n");

              return (
                <div className="space-y-5">
                  <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-semibold">
                        Form Answers ({qa.answers.length})
                      </h3>
                      {qa.answers.length > 0 ? (
                        <CopyButton text={copyAll} label="Copy all answers" />
                      ) : null}
                    </div>
                    <ol className="mt-4 space-y-4">
                      {qa.answers.map((item, idx) => {
                        const val = editableQaAnswers[idx] ?? item.answer;
                        const overLimit =
                          item.charLimit !== null && val.length > item.charLimit;
                        const badge = classificationBadge(item.classification);
                        return (
                          <li
                            key={idx}
                            className="rounded-2xl border border-border bg-background p-4 text-xs"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <p className="font-semibold text-foreground">
                                {idx + 1}. {item.question}
                              </p>
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "rounded-full border px-2.5 py-0.5 text-[11px]",
                                    badge.className,
                                  )}
                                >
                                  {badge.label}
                                </span>
                                <CopyButton text={val} />
                              </div>
                            </div>
                            <RoundedTextarea
                              rows={3}
                              value={val}
                              onChange={(e) =>
                                setEditableQaAnswers((prev) => ({
                                  ...prev,
                                  [idx]: e.target.value,
                                }))
                              }
                              wrapperClassName="mt-2 bg-surface"
                              className="p-2.5 text-sm"
                            />
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-muted">{item.note}</span>
                              <span
                                className={cn(
                                  "font-mono text-[11px]",
                                  overLimit ? "font-semibold text-rose-700" : "text-muted",
                                )}
                              >
                                {val.length}
                                {item.charLimit !== null
                                  ? ` / ${item.charLimit} chars`
                                  : " chars"}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                    <EvidenceBadges evidence={results.application_qa.evidence} />
                  </div>

                  {qa.checklist.length > 0 ? (
                    <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                      <h3 className="text-base font-semibold">
                        Application Checklist
                      </h3>
                      <ul className="mt-3 space-y-2.5 text-xs">
                        {qa.checklist.map((step, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-3 rounded-xl border border-border bg-background p-3"
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(checkedChecklist[i])}
                              onChange={(e) =>
                                setCheckedChecklist((prev) => ({
                                  ...prev,
                                  [i]: e.target.checked,
                                }))
                              }
                              className="mt-0.5 cursor-pointer"
                            />
                            <div>
                              <p className="font-medium text-foreground">
                                {step.item}{" "}
                                <span className="font-mono text-[10px] uppercase text-muted">
                                  ({step.category}
                                  {step.required ? " · required" : ""})
                                </span>
                              </p>
                              <p className="mt-0.5 text-muted">{step.details}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              );
            })()
          )}
        </div>
      ) : null}

      {/* Tab 5: Outreach */}
      {activeTab === "outreach" ? (
        <div data-print-hidden className="space-y-5">
          {!results.outreach ? (
            <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
              Click <strong>Draft Outreach</strong> to generate role-specific
              recruiter, referral, hiring-manager, and short email drafts.
            </div>
          ) : (
            (() => {
              const out = results.outreach.data;
              const emailCombined = `Subject: ${out.shortApplicationEmail.subject}\n\n${out.shortApplicationEmail.body}`;
              return (
                <div className="grid gap-4 lg:grid-cols-2">
                  {[
                    { title: "Recruiter Message", text: out.recruiterMessage },
                    { title: "Referral Request", text: out.referralRequest },
                    {
                      title: "Hiring Manager Intro",
                      text: out.hiringManagerIntro,
                    },
                    { title: "Short Application Email", text: emailCombined },
                  ].map((card) => (
                    <div
                      key={card.title}
                      className="rounded-3xl border border-border bg-surface p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold">{card.title}</h3>
                        <CopyButton text={card.text} />
                      </div>
                      <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-6 text-muted">
                        {card.text}
                      </pre>
                    </div>
                  ))}
                  <div className="lg:col-span-2">
                    <EvidenceBadges evidence={results.outreach.evidence} />
                  </div>
                </div>
              );
            })()
          )}
        </div>
      ) : null}

      {/* Tab 6: Interview Prep */}
      {activeTab === "interview_prep" ? (
        <div className="space-y-5">
          <div data-print-hidden className="space-y-5">
            {!results.interview_prep ? (
              <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
                Click <strong>Generate Interview Prep</strong> to get likely JD,
                DFC, AptiBooster, React Native, Next.js, and behavioral questions
                plus private preparation gap advice.
              </div>
            ) : (
              (() => {
                const prep = results.interview_prep.data;
                return (
                  <div className="space-y-5">
                    <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-base font-semibold">
                          Likely Questions & Grounded Answer Outlines
                        </h3>
                        <Button
                          variant="secondary"
                          onClick={() => setPrintTarget("interview-prep")}
                          className="px-3.5 py-1.5 text-xs"
                        >
                          Export Interview Q&amp;A PDF
                        </Button>
                      </div>
                      <ul className="mt-4 space-y-4">
                        {prep.technicalQuestions.map((q, idx) => (
                          <li
                            key={idx}
                            className="rounded-2xl border border-border bg-background p-4 text-xs"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-foreground">
                                {q.question}
                              </p>
                              <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[10px] uppercase text-muted">
                                {q.category}
                              </span>
                            </div>
                            <p className="mt-1.5 text-muted">
                              <strong>Tests:</strong> {q.whatInterviewerTests}
                            </p>
                            <ul className="mt-2 list-disc space-y-1 pl-4 text-foreground">
                              {q.answerOutline.map((point, i) => (
                                <li key={i}>{point}</li>
                              ))}
                            </ul>
                          </li>
                        ))}
                      </ul>
                      <EvidenceBadges evidence={results.interview_prep.evidence} />
                    </div>

                    {prep.honestPreparationGaps.length > 0 ? (
                      <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                        <h3 className="text-base font-semibold">
                          Honest Preparation Gaps (Private Coaching)
                        </h3>
                        <ul className="mt-3 space-y-2.5 text-xs">
                          {prep.honestPreparationGaps.map((gap, i) => (
                            <li
                              key={i}
                              className="rounded-xl border border-border bg-background p-3.5"
                            >
                              <p className="font-semibold text-foreground">
                                {gap.area}
                              </p>
                              <p className="mt-1 text-muted">
                                {gap.howToHandleHonesty}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                );
              })()
            )}
          </div>

          {results.interview_prep ? (
            <InterviewPrepPrintSurface
              prep={results.interview_prep.data}
              companyName={companyName}
              jobTitle={jobTitle}
              active={printTarget === "interview-prep"}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}