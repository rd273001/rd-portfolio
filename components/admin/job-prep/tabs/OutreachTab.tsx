"use client";

import { CopyButton, EvidenceBadges } from "../JobPrepPrimitives";
import type { TaskResultMap } from "../types";

type OutreachTabProps = {
  result?: TaskResultMap["outreach"];
};

/** Displays copy-ready recruiter, referral, hiring-manager, and short email drafts. */
export function OutreachTab({ result }: OutreachTabProps) {
  if (!result) {
    return (
      <div data-print-hidden className="space-y-5">
        <div className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
          Click <strong>Draft Outreach</strong> to generate role-specific
          recruiter, referral, hiring-manager, and short email drafts.
        </div>
      </div>
    );
  }

  const out = result.data;
  const emailCombined = `Subject: ${out.shortApplicationEmail.subject}\n\n${out.shortApplicationEmail.body}`;

  return (
    <div data-print-hidden className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2">
        {[
          { title: "Recruiter Message", text: out.recruiterMessage },
          { title: "Referral Request", text: out.referralRequest },
          { title: "Hiring Manager Intro", text: out.hiringManagerIntro },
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
          <EvidenceBadges evidence={result.evidence} />
        </div>
      </div>
    </div>
  );
}
