"use client";

import { useMemo } from "react";

import { cn } from "@/lib/cn";

import {
  CopyButton,
  EvidenceBadges,
  RoundedTextarea,
} from "../JobPrepPrimitives";
import { classificationBadge, formatQaCopyAllText } from "../jobPrep.logic";
import type { TaskResultMap } from "../types";

type ApplicationQaTabProps = {
  result?: TaskResultMap["application_qa"];
  editableQaAnswers: Record<number, string>;
  checkedChecklist: Record<number, boolean>;
  onChangeAnswer: (index: number, value: string) => void;
  onToggleChecklist: (index: number, checked: boolean) => void;
};

/** Renders editable application-form question answers, character counters, and checklist items. */
export function ApplicationQaTab({
  result,
  editableQaAnswers,
  checkedChecklist,
  onChangeAnswer,
  onToggleChecklist,
}: ApplicationQaTabProps) {
  const copyAll = useMemo(() => {
    if (!result) {
      return "";
    }
    return formatQaCopyAllText(result.data.answers, editableQaAnswers);
  }, [result, editableQaAnswers]);

  if (!result) {
    return (
      <div data-print-hidden className="space-y-5">
        <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
          Add form questions or screenshots under{" "}
          <strong>Target application context</strong> and click{" "}
          <strong>Answer Form &amp; Checklist</strong>. Questions keep their
          exact order and respect stated character limits.
        </div>
      </div>
    );
  }

  const qa = result.data;

  return (
    <div data-print-hidden className="space-y-5">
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
                    onChange={(e) => onChangeAnswer(idx, e.target.value)}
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
          <EvidenceBadges evidence={result.evidence} />
        </div>

        {qa.checklist.length > 0 ? (
          <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <h3 className="text-base font-semibold">Application Checklist</h3>
            <ul className="mt-3 space-y-2.5 text-xs">
              {qa.checklist.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 rounded-xl border border-border bg-background p-3"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checkedChecklist[i])}
                    onChange={(e) => onToggleChecklist(i, e.target.checked)}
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
    </div>
  );
}
