"use client";

import { useEffect, useRef, useState, type ClipboardEvent } from "react";

import { CustomSelect } from "@/components/forms/CustomSelect";
import { AccordionCard } from "@/components/primitives";
import type { ConfirmedPersonalProfile } from "@/lib/ai/context/privateCareerContext";
import type { MasterResumeVariant } from "@/lib/ai/resume/types";
import type { RoleFocus } from "@/lib/ai/schemas/workbench";
import { cn } from "@/lib/cn";

import { RoundedTextarea, inputClass } from "./JobPrepPrimitives";
import {
  ROLE_OPTIONS,
  type AttachmentImage,
  type JobInputState,
} from "./types";

type JobContextPanelProps = {
  modelName: string;
  jobInput: JobInputState;
  onFieldChange: <K extends keyof JobInputState>(
    field: K,
    value: JobInputState[K],
  ) => void;
  onMasterVariantChange: (variant: MasterResumeVariant) => void;
  images: AttachmentImage[];
  imageError: string | null;
  onAddImageFiles: (files: FileList | File[]) => Promise<void>;
  onRemoveImage: (id: string) => void;
  personalProfile: ConfirmedPersonalProfile;
  onUpdatePersonalProfile: (
    updater: (prev: ConfirmedPersonalProfile) => ConfirmedPersonalProfile,
  ) => void;
};

/** Captures target job details, screenshots, and local-only profile overrides for AI tasks. */
export function JobContextPanel({
  modelName,
  jobInput,
  onFieldChange,
  onMasterVariantChange,
  images,
  imageError,
  onAddImageFiles,
  onRemoveImage,
  personalProfile,
  onUpdatePersonalProfile,
}: JobContextPanelProps) {
  const pasteZoneRef = useRef<HTMLDivElement | null>(null);
  const [isPasteZoneFocused, setIsPasteZoneFocused] = useState(false);
  const [showQuestionsAccordion, setShowQuestionsAccordion] = useState(false);
  const [showCustomDetailsAccordion, setShowCustomDetailsAccordion] =
    useState(false);

  useEffect(() => {
    function handleDocumentMouseDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (
        pasteZoneRef.current &&
        target &&
        !pasteZoneRef.current.contains(target)
      ) {
        if (pasteZoneRef.current.contains(document.activeElement)) {
          pasteZoneRef.current.blur();
        }
        setIsPasteZoneFocused(false);
      }
    }

    document.addEventListener("mousedown", handleDocumentMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleDocumentMouseDown);
    };
  }, []);

  function handlePasteImages(event: ClipboardEvent<HTMLDivElement>) {
    // Only intercept image paste when the drop/paste box itself holds focus so
    // pasting text into adjacent inputs or textareas keeps normal browser behavior.
    if (
      !pasteZoneRef.current ||
      !pasteZoneRef.current.contains(document.activeElement)
    ) {
      return;
    }
    const items = event.clipboardData?.items;
    if (!items) {
      return;
    }
    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          imageFiles.push(file);
        }
      }
    }
    if (imageFiles.length > 0) {
      event.preventDefault();
      void onAddImageFiles(imageFiles);
    }
  }

  return (
    <div
      data-print-hidden
      className="rounded-3xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
            1 · Target application context
          </p>
          <p className="mt-1 text-xs text-muted">
            Model: <code className="font-mono">{modelName}</code> (free tier,
            stateless) · Never overwrites master resume files.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["mobile", "web"] as MasterResumeVariant[]).map((variant) => (
            <button
              key={variant}
              type="button"
              onClick={() => onMasterVariantChange(variant)}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition",
                jobInput.masterVariant === variant
                  ? "bg-foreground text-background"
                  : "border border-border bg-background text-muted hover:text-foreground",
              )}
            >
              {variant === "mobile"
                ? "Master: Mobile / RN"
                : "Master: Web / Next.js"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-xs font-medium text-muted">
          Company Name
          <input
            type="text"
            value={jobInput.companyName}
            onChange={(e) => onFieldChange("companyName", e.target.value)}
            placeholder="e.g. Infosys, Quixta"
            className={inputClass}
          />
        </label>
        <label className="block text-xs font-medium text-muted">
          Job Title
          <input
            type="text"
            value={jobInput.jobTitle}
            onChange={(e) => onFieldChange("jobTitle", e.target.value)}
            placeholder="e.g. React Native Developer"
            className={inputClass}
          />
        </label>
        <div className="block text-xs font-medium text-muted">
          <span className="block">Role Focus</span>
          <CustomSelect
            id="workbench-role-focus"
            tone="light"
            value={jobInput.roleFocus}
            onChange={(val) => onFieldChange("roleFocus", val as RoleFocus)}
            options={ROLE_OPTIONS}
            placeholder="Select role focus..."
            triggerClassName="mt-1.5 min-h-0 px-3.5 py-2.5 text-sm leading-5 border-border bg-background hover:border-[#a3a3a3] focus:border-foreground/40 focus:bg-background focus:ring-2 focus:ring-foreground/15"
          />
        </div>
        <label className="block text-xs font-medium text-muted">
          Job URL (optional)
          <input
            type="url"
            value={jobInput.jobUrl}
            onChange={(e) => onFieldChange("jobUrl", e.target.value)}
            placeholder="https://..."
            className={inputClass}
          />
        </label>
      </div>

      <div className="mt-4">
        <label className="block text-xs font-medium text-muted">
          Job Description (paste complete JD text — or add screenshots below)
          <RoundedTextarea
            rows={5}
            value={jobInput.jdText}
            onChange={(e) => onFieldChange("jdText", e.target.value)}
            placeholder="Paste full job description, responsibilities, required skills, and experience criteria..."
          />
        </label>
      </div>

      {/* Screenshot Upload / Paste */}
      <div
        ref={pasteZoneRef}
        tabIndex={0}
        onFocus={() => setIsPasteZoneFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsPasteZoneFocused(false);
          }
        }}
        onPaste={handlePasteImages}
        className={cn(
          "mt-4 rounded-2xl border border-dashed bg-background p-4 transition-all focus:outline-none",
          isPasteZoneFocused
            ? "border-foreground/50 ring-2 ring-foreground/10"
            : "border-border",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-foreground">
              Screenshots of JD, instructions, or application forms (up to 4)
            </p>
            <p className="text-xs text-muted">
              Upload PNG/JPEG/WebP (max 3 MB each) or click this box and press
              Ctrl+V.
            </p>
          </div>
          <label className="cursor-pointer rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground transition hover:border-foreground/30">
            Add screenshots
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => {
                if (e.target.files) {
                  void onAddImageFiles(e.target.files);
                  e.target.value = "";
                }
              }}
            />
          </label>
        </div>

        {imageError ? (
          <p className="mt-2 text-xs font-medium text-red-600">{imageError}</p>
        ) : null}

        {images.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-3">
            {images.map((img) => (
              <li
                key={img.id}
                className="relative flex items-center gap-2 rounded-xl border border-border bg-surface p-2 pr-7"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.previewUrl}
                  alt={img.name}
                  className="size-10 rounded-lg object-cover"
                />
                <span className="max-w-36 truncate text-xs text-muted">
                  {img.name}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${img.name}`}
                  onClick={() => onRemoveImage(img.id)}
                  className="absolute top-1.5 right-1.5 cursor-pointer rounded px-1 text-xs text-muted hover:text-foreground"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {/* Optional Collapsible Inputs */}
      <div className="mt-4 grid items-start gap-3 sm:grid-cols-2">
        <AccordionCard
          open={showQuestionsAccordion}
          onToggle={() => setShowQuestionsAccordion((prev) => !prev)}
          title="Application Questions & Instructions"
          subtitle="For form questions, word limits & requirements"
          icon={
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          }
          badge={
            jobInput.applicationQuestions.trim() ||
            jobInput.applicationInstructions.trim() ? (
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                Configured
              </span>
            ) : null
          }
        >
          <div className="space-y-3">
            <label className="block text-xs text-muted">
              Application Questions (include character limits if any)
              <RoundedTextarea
                rows={4}
                value={jobInput.applicationQuestions}
                onChange={(e) =>
                  onFieldChange("applicationQuestions", e.target.value)
                }
                placeholder="1. Why do you want to join? (Max 300 chars)&#10;2. Describe a production app you built."
              />
            </label>
            <label className="block text-xs text-muted">
              Application Instructions / Required Documents
              <RoundedTextarea
                rows={3}
                value={jobInput.applicationInstructions}
                onChange={(e) =>
                  onFieldChange("applicationInstructions", e.target.value)
                }
                placeholder="Attach updated resume, cover letter PDF, latest compensation letter..."
              />
            </label>
          </div>
        </AccordionCard>

        <AccordionCard
          open={showCustomDetailsAccordion}
          onToggle={() => setShowCustomDetailsAccordion((prev) => !prev)}
          title="Custom Resume Override & Personal Notes"
          subtitle="LaTeX drafts, referral context, CTC & notice period"
          icon={
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="4" y1="21" x2="4" y2="14" />
              <line x1="4" y1="10" x2="4" y2="3" />
              <line x1="12" y1="21" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12" y2="3" />
              <line x1="20" y1="21" x2="20" y2="16" />
              <line x1="20" y1="12" x2="20" y2="3" />
              <line x1="1" y1="14" x2="7" y2="14" />
              <line x1="9" y1="8" x2="15" y2="8" />
              <line x1="17" y1="16" x2="23" y2="16" />
            </svg>
          }
          badge={
            jobInput.customResumeText.trim() ||
            jobInput.userNotes.trim() ||
            personalProfile.noticePeriod ||
            personalProfile.expectedCtc ? (
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                Configured
              </span>
            ) : null
          }
        >
          <div className="space-y-3">
            <label className="block text-xs text-muted">
              Optional Custom Resume Text / LaTeX snippet (to compare)
              <RoundedTextarea
                rows={3}
                value={jobInput.customResumeText}
                onChange={(e) =>
                  onFieldChange("customResumeText", e.target.value)
                }
                placeholder="Optional: paste text from another resume draft to compare against the JD..."
              />
            </label>
            <label className="block text-xs text-muted">
              Tailoring Instructions &amp; Context (project swaps, focus,
              referral)
              <RoundedTextarea
                rows={2}
                value={jobInput.userNotes}
                onChange={(e) => onFieldChange("userNotes", e.target.value)}
                placeholder="Optional: e.g. Swap RentPeCar in for Certificate Generator; emphasize Next.js + Supabase..."
              />
            </label>
            <div className="grid grid-cols-2 gap-2 border-t border-border/70 pt-3">
              <input
                type="text"
                value={personalProfile.noticePeriod ?? ""}
                onChange={(e) =>
                  onUpdatePersonalProfile((p) => ({
                    ...p,
                    noticePeriod: e.target.value,
                  }))
                }
                placeholder="Confirmed notice period"
                className={inputClass}
              />
              <input
                type="text"
                value={personalProfile.expectedCtc ?? ""}
                onChange={(e) =>
                  onUpdatePersonalProfile((p) => ({
                    ...p,
                    expectedCtc: e.target.value,
                  }))
                }
                placeholder="Confirmed expected CTC"
                className={inputClass}
              />
              <input
                type="text"
                value={personalProfile.currentLocation ?? ""}
                onChange={(e) =>
                  onUpdatePersonalProfile((p) => ({
                    ...p,
                    currentLocation: e.target.value,
                  }))
                }
                placeholder="Current location"
                className={inputClass}
              />
              <input
                type="text"
                value={personalProfile.relocationWillingness ?? ""}
                onChange={(e) =>
                  onUpdatePersonalProfile((p) => ({
                    ...p,
                    relocationWillingness: e.target.value,
                  }))
                }
                placeholder="Relocation preference"
                className={inputClass}
              />
            </div>
            <p className="text-[11px] text-muted">
              Saved only in your browser&apos;s localStorage and sent only with
              your admin requests.
            </p>
          </div>
        </AccordionCard>
      </div>
    </div>
  );
}
