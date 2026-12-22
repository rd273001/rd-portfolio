"use client";

import {
  useActionState,
  useId,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from "react";

import {
  resetResumeAction,
  uploadResumeAction,
  type ResumeActionState,
} from "@/app/admin/resume/actions";
import { ActionSubmitButton } from "@/components/admin/ActionSubmitButton";
import { Button } from "@/components/primitives";
import { cn } from "@/lib/cn";
import {
  MAX_RESUME_PDF_BYTES,
  PUBLIC_RESUME_ROUTE,
} from "@/lib/resume/constants";
import { formatByteSize } from "@/lib/resume/validation";

type ResumeManagerProps = {
  source: "supabase" | "fallback";
  uploadedSizeBytes: number | null;
  uploadedUpdatedAt: string | null;
  fallbackSizeBytes: number | null;
  storageError?: string;
};

type SelectedFileInfo = {
  name: string;
  sizeBytes: number;
};

/** Formats an ISO timestamp into a deterministic UTC date-time string to avoid hydration drift. */
function formatUtcTimestamp(iso: string | null): string {
  if (!iso) {
    return "Bundled in build";
  }

  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }

  return `${parsed.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

/** Admin UI for inspecting the live `/resume` source, uploading a new PDF, or reverting to fallback. */
export function ResumeManager({
  source,
  uploadedSizeBytes,
  uploadedUpdatedAt,
  fallbackSizeBytes,
  storageError,
}: ResumeManagerProps) {
  const fileInputId = useId();
  const fileErrorId = useId();

  const [uploadState, uploadFormAction] = useActionState<
    ResumeActionState,
    FormData
  >(uploadResumeAction, null);
  const [resetState, resetFormAction] = useActionState<
    ResumeActionState,
    FormData
  >(resetResumeAction, null);

  const [selectedFile, setSelectedFile] = useState<SelectedFileInfo | null>(
    null,
  );
  const [clientError, setClientError] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const activeSizeBytes =
    source === "supabase" ? uploadedSizeBytes : fallbackSizeBytes;
  const previewHref = uploadState?.completedAt
    ? `${PUBLIC_RESUME_ROUTE}?t=${uploadState.completedAt}`
    : PUBLIC_RESUME_ROUTE;

  const feedbackBanner = resetState?.error
    ? { tone: "error" as const, text: resetState.error }
    : uploadState?.error
      ? { tone: "error" as const, text: uploadState.error }
      : uploadState?.message
        ? { tone: "success" as const, text: uploadState.message }
        : resetState?.message
          ? { tone: "success" as const, text: resetState.message }
          : null;

  /** Pre-validates PDF extension and size before sending a Server Action payload. */
  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;

    if (!file) {
      setSelectedFile(null);
      setClientError(null);
      return;
    }

    const isPdfMime = file.type === "application/pdf";
    const hasPdfExt = /\.pdf$/i.test(file.name);

    if (!isPdfMime && !hasPdfExt) {
      setSelectedFile(null);
      setClientError("Please choose a valid .pdf file.");
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setClientError("Select a non-empty PDF file to upload.");
      return;
    }

    if (file.size > MAX_RESUME_PDF_BYTES) {
      setSelectedFile(null);
      setClientError("Resume PDF must be 4 MB or smaller.");
      return;
    }

    setSelectedFile({ name: file.name, sizeBytes: file.size });
    setClientError(null);
  }

  /** Blocks empty or invalid client submissions before hitting the Server Action. */
  function handleUploadSubmit(event: SubmitEvent<HTMLFormElement>) {
    const input = event.currentTarget.elements.namedItem("file");
    const file =
      input instanceof HTMLInputElement ? (input.files?.[0] ?? null) : null;

    if (!file) {
      event.preventDefault();
      setClientError("Select a PDF file to upload.");
      return;
    }

    if (clientError) {
      event.preventDefault();
      return;
    }

    setSelectedFile(null);
    setConfirmingReset(false);
  }

  return (
    <div className="mt-8 space-y-6">
      {storageError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
        >
          Supabase Storage returned an error while checking the active file:{" "}
          {storageError}. Visitors currently receive the bundled fallback PDF.
        </div>
      ) : null}

      {feedbackBanner ? (
        <div
          role={feedbackBanner.tone === "error" ? "alert" : "status"}
          className={cn(
            "rounded-xl border p-4 text-sm",
            feedbackBanner.tone === "error"
              ? "border-red-300 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
              : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
          )}
        >
          {feedbackBanner.text}
        </div>
      ) : null}

      {/* Active Resume Status */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">
              Active public resume
            </h2>
            <p className="mt-1 text-sm text-muted">
              Served inline at{" "}
              <code className="font-mono text-[13px] text-foreground">
                {PUBLIC_RESUME_ROUTE}
              </code>{" "}
              with conditional ETag caching so updates take effect right away.
            </p>
          </div>
          <a
            href={previewHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center whitespace-nowrap rounded-full border border-foreground/20 bg-foreground/4 px-5 text-center text-sm font-medium text-foreground transition duration-150 ease-out active:scale-[0.98] active:border-foreground/30 active:bg-foreground/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground [@media(hover:hover)]:hover:border-foreground/30 [@media(hover:hover)]:hover:bg-foreground/8"
          >
            Open live /resume
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>

        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-background p-4">
            <dt className="text-xs font-medium text-muted">Source</dt>
            <dd className="mt-1.5 text-sm font-semibold text-foreground">
              {source === "supabase"
                ? "Supabase Storage (dynamic)"
                : "Bundled fallback (/public)"}
            </dd>
          </div>

          <div className="rounded-xl border border-border bg-background p-4">
            <dt className="text-xs font-medium text-muted">Active file size</dt>
            <dd className="mt-1.5 text-sm font-semibold tabular-nums text-foreground">
              {activeSizeBytes !== null
                ? formatByteSize(activeSizeBytes)
                : "Unknown"}
            </dd>
          </div>

          <div className="rounded-xl border border-border bg-background p-4">
            <dt className="text-xs font-medium text-muted">Last updated</dt>
            <dd className="mt-1.5 text-sm font-semibold tabular-nums text-foreground">
              {source === "supabase"
                ? formatUtcTimestamp(uploadedUpdatedAt)
                : "Bundled in build"}
            </dd>
          </div>
        </dl>
      </section>

      {/* Upload New Resume PDF */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">
          Upload new resume PDF
        </h2>
        <p className="mt-1 text-sm text-muted">
          Replaces the active file in private Supabase Storage immediately — no
          git commit or redeploy required. Maximum size: 4 MB (PDF only).
        </p>

        <form
          action={uploadFormAction}
          onSubmit={handleUploadSubmit}
          noValidate
          className="mt-5 space-y-4"
        >
          <div className="flex flex-col gap-2">
            <label
              htmlFor={fileInputId}
              className="text-xs font-medium text-foreground"
            >
              Resume PDF file
            </label>
            <input
              // Key resets the native file input cleanly after a successful upload without an effect.
              key={uploadState?.completedAt ?? 0}
              id={fileInputId}
              name="file"
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              aria-invalid={Boolean(clientError)}
              aria-describedby={clientError ? fileErrorId : undefined}
              className={cn(
                "block w-full cursor-pointer rounded-xl border bg-background px-3.5 py-2.5 text-sm text-foreground",
                "file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-foreground file:px-3.5 file:py-1.5 file:text-xs file:font-medium file:text-background",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                clientError
                  ? "border-red-600/60 focus-visible:border-red-600"
                  : "border-border hover:border-foreground/25",
              )}
            />
            {clientError ? (
              <p
                id={fileErrorId}
                role="alert"
                className="text-xs text-red-700 dark:text-red-400"
              >
                {clientError}
              </p>
            ) : selectedFile ? (
              <p className="text-xs text-muted tabular-nums">
                Ready to upload:{" "}
                <span className="font-medium text-foreground">
                  {selectedFile.name}
                </span>{" "}
                ({formatByteSize(selectedFile.sizeBytes)})
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ActionSubmitButton
              variant="primary"
              busyLabel="Uploading PDF…"
              className="px-5"
            >
              Upload &amp; publish PDF
            </ActionSubmitButton>
          </div>
        </form>
      </section>

      {/* Revert to Bundled Fallback */}
      {source === "supabase" ? (
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">
            Revert to bundled fallback
          </h2>
          <p className="mt-1 text-sm text-muted">
            Deletes the uploaded PDF from Supabase Storage so{" "}
            <code className="font-mono text-[13px] text-foreground">
              {PUBLIC_RESUME_ROUTE}
            </code>{" "}
            serves{" "}
            <code className="font-mono text-[13px] text-foreground">
              public/resume/ravi-dubey-resume.pdf
            </code>
            {fallbackSizeBytes !== null
              ? ` (${formatByteSize(fallbackSizeBytes)})`
              : ""}
            .
          </p>

          <div className="mt-4">
            {confirmingReset ? (
              <div className="flex flex-wrap items-center gap-3">
                <form
                  action={resetFormAction}
                  onSubmit={() => setConfirmingReset(false)}
                >
                  <ActionSubmitButton
                    variant="primary"
                    busyLabel="Reverting…"
                    className="bg-red-600 text-white hover:bg-red-700"
                  >
                    Confirm revert
                  </ActionSubmitButton>
                </form>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setConfirmingReset(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setConfirmingReset(true)}
              >
                Revert to bundled PDF
              </Button>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}