"use client";

import { useMemo } from "react";

import { Button } from "@/components/primitives";
import { serializeResumeToLatex } from "@/lib/ai/resume/latexSerializer";
import {
  estimateResumeBudget,
  getResumeProjectBank,
} from "@/lib/ai/resume/masterResumes";
import type {
  MasterResumeDocument,
  MasterResumeVariant,
} from "@/lib/ai/resume/types";
import type { RoleFocus } from "@/lib/ai/schemas/workbench";
import { cn } from "@/lib/cn";

import { ResumeAtsPreview } from "../../ResumeAtsPreview";
import {
  CopyButton,
  EvidenceBadges,
  RoundedTextarea,
} from "../JobPrepPrimitives";
import { assembleTailoredResume, downloadLatexFile } from "../jobPrep.logic";
import type {
  BulletDecision,
  PrintTarget,
  ResumeReviewState,
  SummaryDecision,
  TaskResultMap,
} from "../types";

type ResumeTailorTabProps = {
  baseMaster: MasterResumeDocument;
  masterVariant: MasterResumeVariant;
  companyName: string;
  roleFocus: RoleFocus;
  review: ResumeReviewState;
  result?: TaskResultMap["resume_tailor"];
  printTarget: PrintTarget;
  onSetPrintTarget: (target: PrintTarget) => void;
  onSetSummaryDecision: (decision: SummaryDecision) => void;
  onEditCustomSummary: (text: string) => void;
  onSetBulletDecision: (targetId: string, decision: BulletDecision) => void;
  onToggleBaseProjectCheckbox: (projectId: string) => void;
  onToggleBankProjectPill: (projectId: string) => void;
  onSetUseTailoredSkills: (enabled: boolean) => void;
};

/** Renders resume tailoring diff controls, 1-page budget checks, LaTeX/PDF exports, and ATS preview. */
export function ResumeTailorTab({
  baseMaster,
  masterVariant,
  companyName,
  roleFocus,
  review,
  result,
  printTarget,
  onSetPrintTarget,
  onSetSummaryDecision,
  onEditCustomSummary,
  onSetBulletDecision,
  onToggleBaseProjectCheckbox,
  onToggleBankProjectPill,
  onSetUseTailoredSkills,
}: ResumeTailorTabProps) {
  const resumeTailorResult = result?.data;

  // Assemble the resume preview and serialize LaTeX only inside this active tab
  // so typing in unrelated inputs or viewing other tabs pays zero serialization cost.
  const assembledResume = useMemo(
    () =>
      assembleTailoredResume({
        baseMaster,
        masterVariant,
        review,
        resumeTailorResult,
      }),
    [baseMaster, masterVariant, review, resumeTailorResult],
  );

  const projectBank = useMemo(
    () => getResumeProjectBank(masterVariant),
    [masterVariant],
  );

  const resumeBudget = useMemo(
    () => estimateResumeBudget(assembledResume, baseMaster),
    [assembledResume, baseMaster],
  );

  const assembledLatex = useMemo(
    () => serializeResumeToLatex(assembledResume),
    [assembledResume],
  );

  return (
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
                  {(["proposed", "original", "custom"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSetSummaryDecision(mode)}
                      className={cn(
                        "cursor-pointer rounded-full px-3 py-1 capitalize",
                        review.summaryDecision === mode
                          ? "bg-foreground text-background"
                          : "border border-border bg-background text-muted",
                      )}
                    >
                      {mode}
                    </button>
                  ))}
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
                    value={review.customSummary}
                    onChange={(e) => onEditCustomSummary(e.target.value)}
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
                  const dec = review.bulletDecisions[change.targetId] ?? {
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
                              onSetBulletDecision(change.targetId, {
                                status: "approved",
                                text: change.proposed,
                              })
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
                              onSetBulletDecision(change.targetId, {
                                status: "rejected",
                                text: change.original,
                              })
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
                          onSetBulletDecision(change.targetId, {
                            status: "edited",
                            text: e.target.value,
                          })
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
                    const checked = review.selectedProjectIds.includes(proj.id);
                    return (
                      <label
                        key={proj.id}
                        className="inline-flex cursor-pointer items-center gap-1.5"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleBaseProjectCheckbox(proj.id)}
                        />
                        <span>{proj.name}</span>
                      </label>
                    );
                  })}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={review.useTailoredSkills}
                    onChange={(e) => onSetUseTailoredSkills(e.target.checked)}
                  />
                  <span>Use tailored skills ordering</span>
                </label>
              </div>

              {result?.evidence ? (
                <EvidenceBadges evidence={result.evidence} />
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
                Select any verified portfolio project; selecting a new one when
                full replaces the last slot to preserve 1 page.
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
                  onClick={() => onToggleBankProjectPill(proj.id)}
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
              onClick={() =>
                downloadLatexFile(assembledLatex, companyName, roleFocus)
              }
              className="cursor-pointer rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-foreground/30"
            >
              Download .tex
            </button>
            <Button
              onClick={() => onSetPrintTarget("resume")}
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
  );
}
