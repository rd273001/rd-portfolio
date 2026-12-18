"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import type { ResolvedEvidence } from "@/lib/ai/context/portfolioFacts";
import type { ConfirmedPersonalProfile } from "@/lib/ai/context/privateCareerContext";
import type {
  MasterResumeDocument,
  MasterResumeVariant,
} from "@/lib/ai/resume/types";
import type {
  ApplicationQaOutput,
  CoverLetterFormat,
  CoverLetterOutput,
  ResumeTailorOutput,
  WorkbenchTask,
} from "@/lib/ai/schemas/workbench";

import {
  buildInitialBulletDecisions,
  computeNextSelectedProjectIds,
  readScreenshotFile,
  resolveRecommendedProjectIds,
} from "./jobPrep.logic";
import {
  MAX_SCREENSHOT_COUNT,
  type AttachmentImage,
  type BulletDecision,
  type EditableCoverLetter,
  type JobInputState,
  type PrintTarget,
  type ResumeReviewState,
  type SummaryDecision,
  type TaskResultMap,
  type WorkbenchErrorState,
} from "./types";

type JobInputAction =
  | {
      type: "set_field";
      field: keyof JobInputState;
      value: JobInputState[keyof JobInputState];
    }
  | {
      type: "set_master_variant";
      variant: MasterResumeVariant;
    };

const INITIAL_JOB_INPUT: JobInputState = {
  companyName: "",
  jobTitle: "",
  jobUrl: "",
  roleFocus: "react-native",
  masterVariant: "mobile",
  jdText: "",
  customResumeText: "",
  applicationQuestions: "",
  applicationInstructions: "",
  userNotes: "",
};

function jobInputReducer(
  state: JobInputState,
  action: JobInputAction,
): JobInputState {
  switch (action.type) {
    case "set_field":
      return { ...state, [action.field]: action.value };
    case "set_master_variant":
      return { ...state, masterVariant: action.variant };
  }
}

type ResumeReviewAction =
  | { type: "reset_for_variant"; projectIds: string[] }
  | {
      type: "apply_tailor_result";
      tailor: ResumeTailorOutput;
      masterVariant: MasterResumeVariant;
      maxProjects: number;
    }
  | { type: "set_summary_decision"; decision: SummaryDecision }
  | { type: "edit_custom_summary"; text: string }
  | { type: "set_bullet_decision"; targetId: string; decision: BulletDecision }
  | { type: "toggle_base_project_checkbox"; projectId: string }
  | {
      type: "toggle_bank_project_pill";
      projectId: string;
      baseMaster: MasterResumeDocument;
    }
  | { type: "set_use_tailored_skills"; enabled: boolean };

function createInitialResumeReviewState(
  initialProjectIds: string[],
): ResumeReviewState {
  return {
    summaryDecision: "proposed",
    customSummary: "",
    bulletDecisions: {},
    selectedProjectIds: initialProjectIds,
    useTailoredSkills: true,
  };
}

function resumeReviewReducer(
  state: ResumeReviewState,
  action: ResumeReviewAction,
): ResumeReviewState {
  switch (action.type) {
    case "reset_for_variant":
      return {
        ...state,
        selectedProjectIds: action.projectIds,
        bulletDecisions: {},
        summaryDecision: "proposed",
      };
    case "apply_tailor_result": {
      const nextProjectIds = resolveRecommendedProjectIds(
        action.tailor.recommendedProjectIds,
        action.masterVariant,
        action.maxProjects,
      );
      return {
        ...state,
        customSummary: action.tailor.tailoredSummary,
        summaryDecision: "proposed",
        bulletDecisions: buildInitialBulletDecisions(action.tailor),
        selectedProjectIds: nextProjectIds ?? state.selectedProjectIds,
      };
    }
    case "set_summary_decision":
      return { ...state, summaryDecision: action.decision };
    case "edit_custom_summary":
      return {
        ...state,
        customSummary: action.text,
        summaryDecision: "custom",
      };
    case "set_bullet_decision":
      return {
        ...state,
        bulletDecisions: {
          ...state.bulletDecisions,
          [action.targetId]: action.decision,
        },
      };
    case "toggle_base_project_checkbox": {
      const exists = state.selectedProjectIds.includes(action.projectId);
      return {
        ...state,
        selectedProjectIds: exists
          ? state.selectedProjectIds.filter((id) => id !== action.projectId)
          : [...state.selectedProjectIds, action.projectId],
      };
    }
    case "toggle_bank_project_pill":
      return {
        ...state,
        selectedProjectIds: computeNextSelectedProjectIds({
          projectId: action.projectId,
          selectedProjectIds: state.selectedProjectIds,
          baseMaster: action.baseMaster,
        }),
      };
    case "set_use_tailored_skills":
      return { ...state, useTailoredSkills: action.enabled };
  }
}

type DeliverablesState = {
  activeTab: WorkbenchTask;
  results: TaskResultMap;
  loadingTask: WorkbenchTask | null;
  errorState: WorkbenchErrorState | null;
  coverLetterFormat: CoverLetterFormat;
  generatedCoverLetterFormat: CoverLetterFormat | null;
  editableCoverLetter: EditableCoverLetter | null;
  editableQaAnswers: Record<number, string>;
  checkedChecklist: Record<number, boolean>;
};

type DeliverablesAction =
  | { type: "set_active_tab"; tab: WorkbenchTask }
  | { type: "task_start"; task: WorkbenchTask }
  | { type: "task_error"; error: WorkbenchErrorState }
  | { type: "task_cancel" }
  | {
      type: "task_success";
      task: WorkbenchTask;
      result: unknown;
      evidence: ResolvedEvidence[];
      warnings: string[];
      requestedCoverLetterFormat: CoverLetterFormat;
    }
  | { type: "set_cover_letter_format"; format: CoverLetterFormat }
  | {
      type: "update_cover_letter";
      field: keyof EditableCoverLetter;
      value: string;
    }
  | { type: "set_qa_answer"; index: number; value: string }
  | { type: "toggle_checklist_item"; index: number; checked: boolean };

const INITIAL_DELIVERABLES_STATE: DeliverablesState = {
  activeTab: "jd_analysis",
  results: {},
  loadingTask: null,
  errorState: null,
  coverLetterFormat: "plain",
  generatedCoverLetterFormat: null,
  editableCoverLetter: null,
  editableQaAnswers: {},
  checkedChecklist: {},
};

function deliverablesReducer(
  state: DeliverablesState,
  action: DeliverablesAction,
): DeliverablesState {
  switch (action.type) {
    case "set_active_tab":
      return { ...state, activeTab: action.tab };
    case "task_start":
      return {
        ...state,
        errorState: null,
        loadingTask: action.task,
        activeTab: action.task,
      };
    case "task_error":
      return {
        ...state,
        errorState: action.error,
        loadingTask: null,
      };
    case "task_cancel":
      return {
        ...state,
        loadingTask: null,
      };
    case "task_success": {
      const nextState: DeliverablesState = {
        ...state,
        loadingTask: null,
        results: {
          ...state.results,
          [action.task]: {
            data: action.result,
            evidence: action.evidence,
            warnings: action.warnings,
          },
        },
      };

      if (action.task === "cover_letter") {
        const cl = action.result as CoverLetterOutput;
        nextState.generatedCoverLetterFormat = action.requestedCoverLetterFormat;
        nextState.editableCoverLetter = {
          subject: cl.subject,
          greeting: cl.greeting,
          body: cl.paragraphs.join("\n\n"),
          closing: cl.closing,
          signOff: cl.signOff,
        };
      }

      if (action.task === "application_qa") {
        const qa = action.result as ApplicationQaOutput;
        const map: Record<number, string> = {};
        qa.answers.forEach((item, idx) => {
          map[idx] = item.answer;
        });
        nextState.editableQaAnswers = map;
        nextState.checkedChecklist = {};
      }

      return nextState;
    }
    case "set_cover_letter_format":
      return { ...state, coverLetterFormat: action.format };
    case "update_cover_letter":
      if (!state.editableCoverLetter) {
        return state;
      }
      return {
        ...state,
        editableCoverLetter: {
          ...state.editableCoverLetter,
          [action.field]: action.value,
        },
      };
    case "set_qa_answer":
      return {
        ...state,
        editableQaAnswers: {
          ...state.editableQaAnswers,
          [action.index]: action.value,
        },
      };
    case "toggle_checklist_item":
      return {
        ...state,
        checkedChecklist: {
          ...state.checkedChecklist,
          [action.index]: action.checked,
        },
      };
  }
}

/** Coordinates workbench form inputs, review edits, abortable AI requests, and PDF print state. */
export function useJobPrepWorkbench({
  masterResumes,
  personalProfile,
}: {
  masterResumes: Record<MasterResumeVariant, MasterResumeDocument>;
  personalProfile: ConfirmedPersonalProfile;
}) {
  const [jobInput, dispatchJobInput] = useReducer(
    jobInputReducer,
    INITIAL_JOB_INPUT,
  );
  const [resumeReview, dispatchResumeReview] = useReducer(
    resumeReviewReducer,
    masterResumes.mobile.projects.map((p) => p.id),
    createInitialResumeReviewState,
  );
  const [deliverables, dispatchDeliverables] = useReducer(
    deliverablesReducer,
    INITIAL_DELIVERABLES_STATE,
  );

  const [images, setImages] = useState<AttachmentImage[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<PrintTarget>(null);

  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!printTarget) {
      return;
    }
    // Wait briefly so data-print-document="active" commits before print capture.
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

  const setJobField = useCallback(
    <K extends keyof JobInputState>(field: K, value: JobInputState[K]) => {
      dispatchJobInput({ type: "set_field", field, value });
    },
    [],
  );

  const handleMasterVariantChange = useCallback(
    (variant: MasterResumeVariant) => {
      dispatchJobInput({ type: "set_master_variant", variant });
      dispatchResumeReview({
        type: "reset_for_variant",
        projectIds: masterResumes[variant].projects.map((p) => p.id),
      });
    },
    [masterResumes],
  );

  const addImageFiles = useCallback(
    async (files: FileList | File[]) => {
      setImageError(null);
      const list = Array.from(files);
      let projectedCount = images.length;

      for (const file of list) {
        if (projectedCount >= MAX_SCREENSHOT_COUNT) {
          setImageError("Maximum 4 screenshot attachments per request.");
          break;
        }
        const read = await readScreenshotFile(file);
        if (!read.ok) {
          setImageError(read.error);
          continue;
        }
        projectedCount += 1;
        setImages((prev) =>
          prev.length >= MAX_SCREENSHOT_COUNT ? prev : [...prev, read.attachment],
        );
      }
    },
    [images.length],
  );

  const removeImage = useCallback((id: string) => {
    setImages((prev) => prev.filter((item) => item.id !== id));
    setImageError(null);
  }, []);

  const handleCancelRequest = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    dispatchDeliverables({ type: "task_cancel" });
  }, []);

  const runTask = useCallback(
    async (task: WorkbenchTask) => {
      abortRef.current?.abort();

      const controller = new AbortController();
      abortRef.current = controller;
      dispatchDeliverables({ type: "task_start", task });

      const requestedVariant = jobInput.masterVariant;
      const requestedCoverLetterFormat = deliverables.coverLetterFormat;

      try {
        const response = await fetch("/api/admin/job-prep", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            task,
            companyName: jobInput.companyName,
            jobTitle: jobInput.jobTitle,
            jobUrl: jobInput.jobUrl,
            roleFocus: jobInput.roleFocus,
            masterVariant: requestedVariant,
            coverLetterFormat: requestedCoverLetterFormat,
            jdText: jobInput.jdText,
            customResumeText: jobInput.customResumeText,
            applicationQuestions: jobInput.applicationQuestions,
            applicationInstructions: jobInput.applicationInstructions,
            userNotes: jobInput.userNotes,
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

        // Ignore stale completions if a newer request took over before response settled.
        if (!mountedRef.current || (abortRef.current && abortRef.current !== controller)) {
          return;
        }

        if (!response.ok || !body.ok) {
          dispatchDeliverables({
            type: "task_error",
            error: {
              message: body.error ?? "Request failed.",
              code: body.code,
              retryable: body.retryable,
            },
          });
          return;
        }

        dispatchDeliverables({
          type: "task_success",
          task,
          result: body.result,
          evidence: body.evidence ?? [],
          warnings: body.warnings ?? [],
          requestedCoverLetterFormat,
        });

        if (task === "resume_tailor") {
          dispatchResumeReview({
            type: "apply_tailor_result",
            tailor: body.result as ResumeTailorOutput,
            masterVariant: requestedVariant,
            maxProjects: masterResumes[requestedVariant].projects.length,
          });
        }
      } catch (error) {
        if (!mountedRef.current || (abortRef.current && abortRef.current !== controller)) {
          return;
        }
        if (error instanceof DOMException && error.name === "AbortError") {
          dispatchDeliverables({
            type: "task_error",
            error: { message: "Generation cancelled.", code: "aborted" },
          });
        } else {
          dispatchDeliverables({
            type: "task_error",
            error: {
              message: "Network error while contacting the workbench API.",
            },
          });
        }
      } finally {
        if (mountedRef.current && abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [
      deliverables.coverLetterFormat,
      images,
      jobInput,
      masterResumes,
      personalProfile,
    ],
  );

  return {
    jobInput,
    setJobField,
    handleMasterVariantChange,
    resumeReview,
    dispatchResumeReview,
    deliverables,
    dispatchDeliverables,
    images,
    imageError,
    addImageFiles,
    removeImage,
    printTarget,
    setPrintTarget,
    handleCancelRequest,
    runTask,
  };
}
