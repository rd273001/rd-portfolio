"use client";

import { cn } from "@/lib/cn";

import { EvidenceBadges } from "../JobPrepPrimitives";
import { classificationBadge } from "../jobPrep.logic";
import type { TaskResultMap } from "../types";

type JdAnalysisTabProps = {
  result?: TaskResultMap["jd_analysis"];
};

/** Displays JD requirement classification, verified ATS keywords, and honest gap notes. */
export function JdAnalysisTab({ result }: JdAnalysisTabProps) {
  if (!result) {
    return (
      <div data-print-hidden className="space-y-5">
        <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
          Click <strong>Analyze JD</strong> to classify every requirement against
          your verified portfolio facts without inventing skills or fake ATS
          scores.
        </div>
      </div>
    );
  }

  const data = result.data;

  return (
    <div data-print-hidden className="space-y-5">
      <div className="space-y-5">
        <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
          <h3 className="text-base font-semibold tracking-tight">
            Role Summary
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted">
            {data.roleSummary}
          </p>
          <EvidenceBadges evidence={result.evidence} />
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
            <h4 className="mt-5 text-sm font-semibold">Section Guidance</h4>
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
              Missing / Gap Terms &amp; Risks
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
    </div>
  );
}
