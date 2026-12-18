"use client";

import { useMemo } from "react";

import { Button } from "@/components/primitives";
import type { MasterResumeDocument } from "@/lib/ai/resume/types";
import type { CoverLetterFormat, WorkbenchTask } from "@/lib/ai/schemas/workbench";

import { CoverLetterPrintSurface } from "../../ResumeAtsPreview";
import {
  CopyButton,
  EvidenceBadges,
  RoundedTextarea,
  inputClass,
} from "../JobPrepPrimitives";
import {
  formatCoverLetterText,
  splitCoverLetterParagraphs,
} from "../jobPrep.logic";
import type {
  EditableCoverLetter,
  PrintTarget,
  TaskResultMap,
} from "../types";

type CoverLetterTabProps = {
  baseMaster: MasterResumeDocument;
  companyName: string;
  jobTitle: string;
  coverLetterFormat: CoverLetterFormat;
  generatedCoverLetterFormat: CoverLetterFormat | null;
  editableCoverLetter: EditableCoverLetter | null;
  result?: TaskResultMap["cover_letter"];
  loadingTask: WorkbenchTask | null;
  printTarget: PrintTarget;
  onSetFormat: (format: CoverLetterFormat) => void;
  onUpdateField: (field: keyof EditableCoverLetter, value: string) => void;
  onRegenerate: () => void;
  onSetPrintTarget: (target: PrintTarget) => void;
};

/** Renders plain/formal cover letter controls, live editor, and the 1-page PDF print surface. */
export function CoverLetterTab({
  baseMaster,
  companyName,
  jobTitle,
  coverLetterFormat,
  generatedCoverLetterFormat,
  editableCoverLetter,
  result,
  loadingTask,
  printTarget,
  onSetFormat,
  onUpdateField,
  onRegenerate,
  onSetPrintTarget,
}: CoverLetterTabProps) {
  const fullCoverLetterText = useMemo(
    () =>
      formatCoverLetterText({
        letter: editableCoverLetter,
        format: coverLetterFormat,
        companyName,
        jobTitle,
      }),
    [editableCoverLetter, coverLetterFormat, companyName, jobTitle],
  );

  return (
    <div className="space-y-5">
      <div data-print-hidden className="space-y-4">
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-xs">
          <input
            type="checkbox"
            checked={coverLetterFormat === "formal_letter"}
            onChange={(e) =>
              onSetFormat(e.target.checked ? "formal_letter" : "plain")
            }
            className="mt-0.5 size-4 rounded border-border accent-foreground"
          />
          <span>
            <span className="font-semibold text-foreground">
              Format as 1-page formal PDF / Doc letter
            </span>
            <span className="mt-0.5 block text-muted">
              Uses formal 1-page business-letter structure (date, recipient block,
              Re: line, 3 structured paragraphs) instead of plain
              application-form text.
            </span>
          </span>
        </label>

        {!editableCoverLetter ? (
          <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
            Click <strong>Draft Cover Letter</strong> to generate an editable,
            verified{" "}
            {coverLetterFormat === "formal_letter"
              ? "formal letter for PDF / Doc attachment"
              : "plain-text cover letter"}{" "}
            grounded in selected project evidence. PDF export is triggered only
            when you click it.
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
                      onClick={onRegenerate}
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
                  onClick={() => onSetPrintTarget("cover-letter")}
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
                  onChange={(e) => onUpdateField("subject", e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-medium text-muted">
                Greeting
                <input
                  type="text"
                  value={editableCoverLetter.greeting}
                  onChange={(e) => onUpdateField("greeting", e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-medium text-muted">
                Body
                <RoundedTextarea
                  rows={9}
                  value={editableCoverLetter.body}
                  onChange={(e) => onUpdateField("body", e.target.value)}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-muted">
                  Closing
                  <input
                    type="text"
                    value={editableCoverLetter.closing}
                    onChange={(e) => onUpdateField("closing", e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="block text-xs font-medium text-muted">
                  Sign-off
                  <input
                    type="text"
                    value={editableCoverLetter.signOff}
                    onChange={(e) => onUpdateField("signOff", e.target.value)}
                    className={inputClass}
                  />
                </label>
              </div>
            </div>

            {result?.evidence ? (
              <EvidenceBadges evidence={result.evidence} />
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
            paragraphs: splitCoverLetterParagraphs(editableCoverLetter.body),
            closing: editableCoverLetter.closing,
            signOff: editableCoverLetter.signOff,
            factIds: result?.data.factIds ?? [],
          }}
          format={coverLetterFormat}
          companyName={companyName}
          jobTitle={jobTitle}
          active={printTarget === "cover-letter"}
        />
      ) : null}
    </div>
  );
}
