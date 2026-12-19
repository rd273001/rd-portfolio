"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";

import { updateFeedbackAction } from "@/app/admin/feedback/actions";
import { Button, LoadingSpinner } from "@/components/primitives";
import { cn } from "@/lib/cn";
import { FIELD_LIMITS } from "@/lib/contact/limits";
import type { FeedbackSubmission } from "@/lib/feedback/types";
import {
  trimFeedbackFields,
  validateFeedbackFields,
  type FeedbackEditableFieldKey,
  type FeedbackEditableFields,
  type FeedbackFieldErrors,
} from "@/lib/feedback/validation";

const EXIT_MS = 180;

type EditFeedbackModalProps = {
  submission: FeedbackSubmission;
  onClose: () => void;
  onOptimisticUpdate: (fields: FeedbackEditableFields) => void;
};

type DraftState = {
  values: FeedbackEditableFields;
  clearedFields: Partial<Record<FeedbackEditableFieldKey, boolean>>;
};

type DraftAction =
  | { type: "change_field"; field: FeedbackEditableFieldKey; value: string }
  | { type: "reset_cleared" };

function editDraftReducer(state: DraftState, action: DraftAction): DraftState {
  switch (action.type) {
    case "change_field":
      return {
        values: {
          ...state.values,
          [action.field]: action.value,
        },
        clearedFields: state.clearedFields[action.field]
          ? state.clearedFields
          : { ...state.clearedFields, [action.field]: true },
      };
    case "reset_cleared":
      return Object.keys(state.clearedFields).length === 0
        ? state
        : { ...state, clearedFields: {} };
  }
}

type ModalActionState = {
  ok: boolean;
  generalError?: string;
  fieldErrors?: FeedbackFieldErrors;
};

const INITIAL_ACTION_STATE: ModalActionState = { ok: false };

/** Accessible modal dialog for editing a feedback entry via useActionState + optimistic preview. */
export function EditFeedbackModal({
  submission,
  onClose,
  onOptimisticUpdate,
}: EditFeedbackModalProps) {
  const [draft, dispatchDraft] = useReducer(editDraftReducer, {
    values: {
      name: submission.name,
      role: submission.role,
      company: submission.company,
      quote: submission.quote,
    },
    clearedFields: {},
  });

  const [closing, setClosing] = useState(false);

  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Separate from requestClose so the submit success path can close the dialog
  // while the surrounding useActionState transition is still resolving.
  const beginClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(onClose, EXIT_MS);
  }, [onClose]);

  const [actionState, formAction, isPending] = useActionState<
    ModalActionState,
    FormData
  >(async (_prev, formData) => {
    const trimmed = trimFeedbackFields({
      name: String(formData.get("name") ?? ""),
      role: String(formData.get("role") ?? ""),
      company: String(formData.get("company") ?? ""),
      quote: String(formData.get("quote") ?? ""),
    });

    const validationErrors = validateFeedbackFields(trimmed);
    if (Object.keys(validationErrors).length > 0) {
      return { ok: false, fieldErrors: validationErrors };
    }

    // Runs inside the active React Form Action transition so FeedbackCard
    // updates immediately and rolls back automatically if the action fails.
    onOptimisticUpdate(trimmed);

    try {
      const result = await updateFeedbackAction(null, formData);

      if (!result.ok) {
        return {
          ok: false,
          generalError: result.error ?? "Failed to update feedback.",
          fieldErrors: result.fieldErrors,
        };
      }

      beginClose();
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        generalError:
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while saving.",
      };
    }
  }, INITIAL_ACTION_STATE);

  const requestClose = useCallback(() => {
    if (closingRef.current || isPending) return;
    beginClose();
  }, [beginClose, isPending]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nameInputRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !closingRef.current && !isPending) {
        event.preventDefault();
        requestClose();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          "input:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex='-1'])",
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isPending, requestClose]);

  const errors = {
    general: actionState.generalError,
    name: draft.clearedFields.name ? undefined : actionState.fieldErrors?.name,
    role: draft.clearedFields.role ? undefined : actionState.fieldErrors?.role,
    company: draft.clearedFields.company
      ? undefined
      : actionState.fieldErrors?.company,
    quote: draft.clearedFields.quote
      ? undefined
      : actionState.fieldErrors?.quote,
  };

  const { name, role, company, quote } = draft.values;

  return (
    <div
      className="fixed inset-0 z-100 flex items-end justify-center p-4 sm:items-center"
      role="presentation"
    >
      <div
        className={cn(
          "absolute inset-0 bg-foreground/40 backdrop-blur-sm",
          closing
            ? "animate-[testimonial-backdrop-out_180ms_ease-in_forwards]"
            : "animate-[testimonial-backdrop-in_220ms_ease-out_both]",
        )}
        onClick={() => {
          if (!isPending) requestClose();
        }}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-feedback-title"
        className={cn(
          "relative flex max-h-[88dvh] w-full max-w-xl flex-col rounded-2xl border border-border bg-surface shadow-2xl",
          closing
            ? "animate-[testimonial-dialog-out_180ms_ease-in_forwards]"
            : "animate-[testimonial-dialog-in_260ms_cubic-bezier(0.16,1,0.3,1)_both]",
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border/70 px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
          <div>
            <h2
              id="edit-feedback-title"
              className="text-base font-semibold text-foreground sm:text-lg"
            >
              Edit feedback
            </h2>
            <p className="mt-1 text-xs text-muted">
              Update collaborator details or quote. Changes update live
              testimonials when published.
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={isPending}
            aria-label="Close dialog"
            className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:opacity-40"
          >
            <svg
              viewBox="0 0 16 16"
              className="size-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <form
          action={formAction}
          onSubmit={() => dispatchDraft({ type: "reset_cleared" })}
          noValidate
          className="flex flex-1 flex-col overflow-hidden"
        >
          <input type="hidden" name="id" value={submission.id} />

          <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
            {errors.general ? (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
              >
                {errors.general}
              </div>
            ) : null}

            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="edit-feedback-name"
                  className="font-medium text-foreground"
                >
                  Name
                </label>
                <span className="font-mono text-muted">
                  {name.length}/{FIELD_LIMITS.name}
                </span>
              </div>
              <input
                ref={nameInputRef}
                id="edit-feedback-name"
                name="name"
                type="text"
                value={name}
                disabled={isPending}
                placeholder="Name"
                onChange={(e) =>
                  dispatchDraft({
                    type: "change_field",
                    field: "name",
                    value: e.target.value,
                  })
                }
                maxLength={FIELD_LIMITS.name}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={
                  errors.name ? "edit-feedback-name-error" : undefined
                }
                className={cn(
                  "min-h-10 w-full appearance-none rounded-xl border px-3.5 text-sm",
                  "bg-background/50 text-foreground outline-none transition-[border-color,background-color] duration-150",
                  "focus:border-foreground focus:bg-surface disabled:opacity-50",
                  errors.name
                    ? "border-red-600/60 focus:border-red-600"
                    : "border-border hover:border-foreground/25",
                )}
              />
              {errors.name ? (
                <p
                  id="edit-feedback-name-error"
                  role="alert"
                  className="text-xs font-medium text-red-600 dark:text-red-400"
                >
                  {errors.name}
                </p>
              ) : null}
            </div>

            {/* Role & Company grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Role */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="edit-feedback-role"
                    className="font-medium text-foreground"
                  >
                    Role / Title
                  </label>
                  <span className="font-mono text-muted">
                    {role.length}/{FIELD_LIMITS.role}
                  </span>
                </div>
                <input
                  id="edit-feedback-role"
                  name="role"
                  type="text"
                  value={role}
                  disabled={isPending}
                  placeholder="e.g. Engineering Manager"
                  onChange={(e) =>
                    dispatchDraft({
                      type: "change_field",
                      field: "role",
                      value: e.target.value,
                    })
                  }
                  maxLength={FIELD_LIMITS.role}
                  aria-invalid={Boolean(errors.role)}
                  aria-describedby={
                    errors.role ? "edit-feedback-role-error" : undefined
                  }
                  className={cn(
                    "min-h-10 w-full appearance-none rounded-xl border px-3.5 text-sm",
                    "bg-background/50 text-foreground outline-none transition-[border-color,background-color] duration-150",
                    "focus:border-foreground focus:bg-surface disabled:opacity-50",
                    errors.role
                      ? "border-red-600/60 focus:border-red-600"
                      : "border-border hover:border-foreground/25",
                  )}
                />
                {errors.role ? (
                  <p
                    id="edit-feedback-role-error"
                    role="alert"
                    className="text-xs font-medium text-red-600 dark:text-red-400"
                  >
                    {errors.role}
                  </p>
                ) : null}
              </div>

              {/* Company */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="edit-feedback-company"
                    className="font-medium text-foreground"
                  >
                    Company{" "}
                    <span className="font-normal text-muted">(optional)</span>
                  </label>
                  <span className="font-mono text-muted">
                    {company.length}/{FIELD_LIMITS.company}
                  </span>
                </div>
                <input
                  id="edit-feedback-company"
                  name="company"
                  type="text"
                  value={company}
                  disabled={isPending}
                  placeholder="e.g. Stripe"
                  onChange={(e) =>
                    dispatchDraft({
                      type: "change_field",
                      field: "company",
                      value: e.target.value,
                    })
                  }
                  maxLength={FIELD_LIMITS.company}
                  aria-invalid={Boolean(errors.company)}
                  aria-describedby={
                    errors.company ? "edit-feedback-company-error" : undefined
                  }
                  className={cn(
                    "min-h-10 w-full appearance-none rounded-xl border px-3.5 text-sm",
                    "bg-background/50 text-foreground outline-none transition-[border-color,background-color] duration-150",
                    "focus:border-foreground focus:bg-surface disabled:opacity-50",
                    errors.company
                      ? "border-red-600/60 focus:border-red-600"
                      : "border-border hover:border-foreground/25",
                  )}
                />
                {errors.company ? (
                  <p
                    id="edit-feedback-company-error"
                    role="alert"
                    className="text-xs font-medium text-red-600 dark:text-red-400"
                  >
                    {errors.company}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Quote */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="edit-feedback-quote"
                  className="font-medium text-foreground"
                >
                  Quote / Testimonial
                </label>
                <span className="font-mono text-muted">
                  {quote.length}/{FIELD_LIMITS.message}
                </span>
              </div>
              <div
                className={cn(
                  "overflow-hidden rounded-xl border bg-background/50 transition-[border-color,background-color] duration-150",
                  "focus-within:bg-surface",
                  isPending && "opacity-50",
                  errors.quote
                    ? "border-red-600/60 focus-within:border-red-600"
                    : "border-border hover:border-foreground/25 focus-within:border-foreground",
                )}
              >
                <textarea
                  id="edit-feedback-quote"
                  name="quote"
                  rows={5}
                  value={quote}
                  disabled={isPending}
                  placeholder="Testimonial or feedback quote..."
                  onChange={(e) =>
                    dispatchDraft({
                      type: "change_field",
                      field: "quote",
                      value: e.target.value,
                    })
                  }
                  maxLength={FIELD_LIMITS.message}
                  aria-invalid={Boolean(errors.quote)}
                  aria-describedby={
                    errors.quote ? "edit-feedback-quote-error" : undefined
                  }
                  className="block min-h-28 max-h-56 w-full resize-y appearance-none border-0 bg-transparent px-3.5 py-2.5 text-sm leading-relaxed text-foreground outline-none"
                />
              </div>
              {errors.quote ? (
                <p
                  id="edit-feedback-quote-error"
                  role="alert"
                  className="text-xs font-medium text-red-600 dark:text-red-400"
                >
                  {errors.quote}
                </p>
              ) : null}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border/70 px-5 py-4 sm:px-7">
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={requestClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isPending}
              aria-busy={isPending}
            >
              {isPending ? (
                <span className="inline-flex items-center gap-2">
                  <LoadingSpinner className="size-3.5" />
                  <span>Saving…</span>
                </span>
              ) : (
                "Save changes"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
