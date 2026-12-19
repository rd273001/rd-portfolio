"use client";

import { useOptimistic, useState } from "react";

import { deleteFeedbackAction } from "@/app/admin/feedback/actions";
import { Button } from "@/components/primitives";
import type { FeedbackSubmission } from "@/lib/feedback/types";
import type { FeedbackEditableFields } from "@/lib/feedback/validation";

import { ActionSubmitButton } from "./ActionSubmitButton";
import { EditFeedbackModal } from "./EditFeedbackModal";
import { FeedbackRowActions } from "./FeedbackRowActions";

type FeedbackCardProps = {
  submission: FeedbackSubmission;
};

function formatTimestamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Displays a single feedback submission with moderation actions and optimistic edit preview. */
export function FeedbackCard({ submission }: FeedbackCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Reflect edited fields immediately during the Server Action transition, then
  // settle into (or roll back to) the revalidated RSC submission prop.
  const [optimisticSubmission, applyOptimistic] = useOptimistic(
    submission,
    (current, patch: FeedbackEditableFields) => ({
      ...current,
      ...patch,
    }),
  );

  const { name, role, company, quote } = optimisticSubmission;

  return (
    <article className="rounded-2xl border border-border bg-surface p-6 shadow-sm transition-all hover:border-foreground/20 sm:p-7">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {optimisticSubmission.status === "published" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium tracking-wide uppercase text-emerald-700 dark:text-emerald-400">
              <span
                className="size-1.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              Published
            </span>
          ) : optimisticSubmission.status === "archived" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-accent/60 px-2.5 py-0.5 text-[11px] font-medium tracking-wide uppercase text-muted">
              <span
                className="size-1.5 rounded-full bg-muted/60"
                aria-hidden="true"
              />
              Archived
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium tracking-wide uppercase text-amber-800 dark:text-amber-400">
              <span
                className="size-1.5 rounded-full bg-amber-500"
                aria-hidden="true"
              />
              Pending Review
            </span>
          )}

          {optimisticSubmission.permissionToPublish ? (
            <span className="inline-flex items-center rounded-full border border-border bg-accent/40 px-2.5 py-0.5 text-[11px] font-medium text-foreground">
              Publish consent: Granted
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-amber-600/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-400">
              Publish consent: None (Private)
            </span>
          )}
        </div>

        <time className="font-mono text-xs text-muted">
          {formatTimestamp(optimisticSubmission.createdAt)}
        </time>
      </div>

      {/* Quote / Testimonial */}
      <blockquote className="mt-5 text-base leading-relaxed text-foreground sm:text-[17px] sm:leading-7">
        “{quote}”
      </blockquote>

      {/* Author Profile */}
      <div className="mt-5 inline-flex max-w-full items-center gap-3 rounded-xl border border-border/80 bg-accent/30 p-2.5 sm:px-3.5 sm:py-2.5">
        <div className="flex size-8 shrink-0 select-none items-center justify-center rounded-full border border-border bg-accent text-[11px] font-semibold text-foreground">
          {getInitials(name)}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <p className="text-sm font-semibold text-foreground">{name}</p>
            {role || company ? (
              <span className="text-xs text-muted">
                {role}
                {company ? ` · ${company}` : ""}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 truncate font-mono text-xs text-muted">
            {optimisticSubmission.email
              ? optimisticSubmission.email
              : "No follow-up email provided"}
          </p>
        </div>
      </div>

      {/* Footer / Actions */}
      <div className="mt-5 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
        {confirmingDelete ? (
          <form
            action={deleteFeedbackAction}
            className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <input type="hidden" name="id" value={optimisticSubmission.id} />
            <p className="text-sm text-muted">
              Delete {name}’s note permanently?
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <ActionSubmitButton
                busyLabel="Deleting…"
                className="border-foreground/30"
              >
                Delete permanently
              </ActionSubmitButton>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="text-xs text-muted">
              {optimisticSubmission.status === "published"
                ? "Live — displayed in testimonials on the homepage."
                : optimisticSubmission.status === "archived"
                  ? "Archived — hidden from the public site."
                  : "Pending — review quote before publishing live."}
            </p>
            <FeedbackRowActions
              submission={optimisticSubmission}
              onEdit={() => setIsEditing(true)}
              onDelete={() => setConfirmingDelete(true)}
            />
          </>
        )}
      </div>

      {isEditing ? (
        <EditFeedbackModal
          submission={optimisticSubmission}
          onClose={() => setIsEditing(false)}
          onOptimisticUpdate={applyOptimistic}
        />
      ) : null}
    </article>
  );
}