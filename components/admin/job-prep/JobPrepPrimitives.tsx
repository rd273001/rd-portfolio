"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { CheckIcon, CopyIcon } from "@/components/primitives";
import type { ResolvedEvidence } from "@/lib/ai/context/portfolioFacts";
import { cn } from "@/lib/cn";

export const inputClass =
  "mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/70 transition-[border-color] duration-150 focus:border-foreground/55 focus:outline-none";

/** Clips native Windows/Chrome scrollbars to the outer rounded border without cutting focus rings. */
export function RoundedTextarea({
  className,
  wrapperClassName,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  wrapperClassName?: string;
}) {
  return (
    <div
      className={cn(
        "mt-1.5 overflow-clip rounded-xl border border-border bg-background transition-[border-color] duration-150 focus-within:border-foreground/55",
        wrapperClassName,
      )}
    >
      <textarea
        {...props}
        className={cn(
          "block w-full resize-y border-0 bg-transparent px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/70 focus:outline-none",
          className,
        )}
      />
    </div>
  );
}

/** One-click clipboard button with temporary confirmation feedback. */
export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:border-foreground/30 active:scale-[0.98]"
    >
      {copied ? (
        <>
          <CheckIcon className="size-3.5" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <CopyIcon className="size-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

/** Renders grounded portfolio evidence links attached to an AI workbench response. */
export function EvidenceBadges({ evidence }: { evidence: ResolvedEvidence[] }) {
  if (evidence.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
        Verified sources:
      </span>
      {evidence.map((item) => (
        <Link
          key={item.id}
          href={item.path}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-full border border-border bg-background px-2.5 py-0.5 text-xs text-muted transition hover:border-foreground/30 hover:text-foreground"
          title={`${item.id} (${item.source})`}
        >
          {item.label} ↗
        </Link>
      ))}
    </div>
  );
}
