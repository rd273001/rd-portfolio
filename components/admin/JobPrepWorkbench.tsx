"use client";

import dynamic from "next/dynamic";

import { Button, LoadingSpinner } from "@/components/primitives";
import { cn } from "@/lib/cn";

import { JobContextPanel } from "./job-prep/JobContextPanel";
import { JdAnalysisTab } from "./job-prep/tabs/JdAnalysisTab";
import { TASK_TABS, type JobPrepWorkbenchProps } from "./job-prep/types";
import { useJobPrepWorkbench } from "./job-prep/useJobPrepWorkbench";
import { usePersonalProfileStore } from "./job-prep/usePersonalProfileStore";

function TabLoadingFallback() {
  return (
    <div
      data-print-hidden
      className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted"
    >
      Loading panel…
    </div>
  );
}

// Defer heavy tab bundles (LaTeX serializer, diff editors, print surfaces)
// until their deliverable tab is activated.
const ResumeTailorTab = dynamic(
  () =>
    import("./job-prep/tabs/ResumeTailorTab").then((m) => m.ResumeTailorTab),
  { loading: () => <TabLoadingFallback /> },
);
const CoverLetterTab = dynamic(
  () => import("./job-prep/tabs/CoverLetterTab").then((m) => m.CoverLetterTab),
  { loading: () => <TabLoadingFallback /> },
);
const ApplicationQaTab = dynamic(
  () =>
    import("./job-prep/tabs/ApplicationQaTab").then((m) => m.ApplicationQaTab),
  { loading: () => <TabLoadingFallback /> },
);
const OutreachTab = dynamic(
  () => import("./job-prep/tabs/OutreachTab").then((m) => m.OutreachTab),
  { loading: () => <TabLoadingFallback /> },
);
const InterviewPrepTab = dynamic(
  () =>
    import("./job-prep/tabs/InterviewPrepTab").then((m) => m.InterviewPrepTab),
  { loading: () => <TabLoadingFallback /> },
);

/** Admin Job-Prep Workbench for grounded JD analysis, resume tailoring, and application exports. */
export function JobPrepWorkbench({
  aiConfigured,
  modelName,
  masterResumes,
}: JobPrepWorkbenchProps) {
  const [personalProfile, updatePersonalProfile] = usePersonalProfileStore();
  const {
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
  } = useJobPrepWorkbench({ masterResumes, personalProfile });

  const { activeTab, results, loadingTask, errorState } = deliverables;
  const baseMaster = masterResumes[jobInput.masterVariant];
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

      <JobContextPanel
        modelName={modelName}
        jobInput={jobInput}
        onFieldChange={setJobField}
        onMasterVariantChange={handleMasterVariantChange}
        images={images}
        imageError={imageError}
        onAddImageFiles={addImageFiles}
        onRemoveImage={removeImage}
        personalProfile={personalProfile}
        onUpdatePersonalProfile={updatePersonalProfile}
      />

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
                  onClick={() =>
                    dispatchDeliverables({ type: "set_active_tab", tab: tab.id })
                  }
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

      {activeTab === "jd_analysis" ? (
        <JdAnalysisTab result={results.jd_analysis} />
      ) : null}

      {activeTab === "resume_tailor" ? (
        <ResumeTailorTab
          baseMaster={baseMaster}
          masterVariant={jobInput.masterVariant}
          companyName={jobInput.companyName}
          roleFocus={jobInput.roleFocus}
          review={resumeReview}
          result={results.resume_tailor}
          printTarget={printTarget}
          onSetPrintTarget={setPrintTarget}
          onSetSummaryDecision={(decision) =>
            dispatchResumeReview({ type: "set_summary_decision", decision })
          }
          onEditCustomSummary={(text) =>
            dispatchResumeReview({ type: "edit_custom_summary", text })
          }
          onSetBulletDecision={(targetId, decision) =>
            dispatchResumeReview({
              type: "set_bullet_decision",
              targetId,
              decision,
            })
          }
          onToggleBaseProjectCheckbox={(projectId) =>
            dispatchResumeReview({
              type: "toggle_base_project_checkbox",
              projectId,
            })
          }
          onToggleBankProjectPill={(projectId) =>
            dispatchResumeReview({
              type: "toggle_bank_project_pill",
              projectId,
              baseMaster,
            })
          }
          onSetUseTailoredSkills={(enabled) =>
            dispatchResumeReview({ type: "set_use_tailored_skills", enabled })
          }
        />
      ) : null}

      {activeTab === "cover_letter" ? (
        <CoverLetterTab
          baseMaster={baseMaster}
          companyName={jobInput.companyName}
          jobTitle={jobInput.jobTitle}
          coverLetterFormat={deliverables.coverLetterFormat}
          generatedCoverLetterFormat={deliverables.generatedCoverLetterFormat}
          editableCoverLetter={deliverables.editableCoverLetter}
          result={results.cover_letter}
          loadingTask={loadingTask}
          printTarget={printTarget}
          onSetFormat={(format) =>
            dispatchDeliverables({ type: "set_cover_letter_format", format })
          }
          onUpdateField={(field, value) =>
            dispatchDeliverables({ type: "update_cover_letter", field, value })
          }
          onRegenerate={() => void runTask("cover_letter")}
          onSetPrintTarget={setPrintTarget}
        />
      ) : null}

      {activeTab === "application_qa" ? (
        <ApplicationQaTab
          result={results.application_qa}
          editableQaAnswers={deliverables.editableQaAnswers}
          checkedChecklist={deliverables.checkedChecklist}
          onChangeAnswer={(index, value) =>
            dispatchDeliverables({ type: "set_qa_answer", index, value })
          }
          onToggleChecklist={(index, checked) =>
            dispatchDeliverables({
              type: "toggle_checklist_item",
              index,
              checked,
            })
          }
        />
      ) : null}

      {activeTab === "outreach" ? (
        <OutreachTab result={results.outreach} />
      ) : null}

      {activeTab === "interview_prep" ? (
        <InterviewPrepTab
          companyName={jobInput.companyName}
          jobTitle={jobInput.jobTitle}
          result={results.interview_prep}
          printTarget={printTarget}
          onSetPrintTarget={setPrintTarget}
        />
      ) : null}
    </div>
  );
}
