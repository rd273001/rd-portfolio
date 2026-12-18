"use client";

import { Button } from "@/components/primitives";

import { InterviewPrepPrintSurface } from "../../ResumeAtsPreview";
import { EvidenceBadges } from "../JobPrepPrimitives";
import type { PrintTarget, TaskResultMap } from "../types";

type InterviewPrepTabProps = {
  companyName: string;
  jobTitle: string;
  result?: TaskResultMap["interview_prep"];
  printTarget: PrintTarget;
  onSetPrintTarget: (target: PrintTarget) => void;
};

/** Renders interview question outlines, honest prep gaps, and the Q&A PDF export surface. */
export function InterviewPrepTab({
  companyName,
  jobTitle,
  result,
  printTarget,
  onSetPrintTarget,
}: InterviewPrepTabProps) {
  const prep = result?.data;

  return (
    <div className="space-y-5">
      <div data-print-hidden className="space-y-5">
        {!prep || !result ? (
          <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
            Click <strong>Generate Interview Prep</strong> to get likely JD, DFC,
            AptiBooster, React Native, Next.js, and behavioral questions plus
            private preparation gap advice.
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-semibold">
                  Likely Questions &amp; Grounded Answer Outlines
                </h3>
                <Button
                  variant="secondary"
                  onClick={() => onSetPrintTarget("interview-prep")}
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
              <EvidenceBadges evidence={result.evidence} />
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
        )}
      </div>

      {prep ? (
        <InterviewPrepPrintSurface
          prep={prep}
          companyName={companyName}
          jobTitle={jobTitle}
          active={printTarget === "interview-prep"}
        />
      ) : null}
    </div>
  );
}
