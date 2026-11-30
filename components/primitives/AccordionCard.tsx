"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export type AccordionCardTone = "default" | "on-dark";

export type AccordionCardProps = {
  open: boolean;
  onToggle: () => void;
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  tone?: AccordionCardTone;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  children: ReactNode;
};

/**
 * Reusable expandable card component with animated height, full-bleed
 * clickable header surface, clean border-only hover feedback, and configurable tones.
 */
export function AccordionCard({
  open,
  onToggle,
  icon,
  title,
  subtitle,
  badge,
  tone = "default",
  className,
  headerClassName,
  contentClassName,
  children,
}: AccordionCardProps) {
  const onDark = tone === "on-dark";

  return (
    <div
      className={cn(
        "rounded-2xl border transition-colors duration-150 overflow-hidden",
        onDark
          ? "border-background/20 bg-background/10 text-background hover:border-background/40"
          : "border-border bg-surface text-foreground hover:border-[#a3a3a3]",
        className,
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          "flex w-full cursor-pointer select-none items-center justify-between gap-3 p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2",
          open
            ? onDark
              ? "hover:bg-white/[0.04] focus-visible:ring-background/40"
              : "hover:bg-black/[0.025] focus-visible:ring-foreground/20"
            : onDark
              ? "focus-visible:ring-background/40"
              : "focus-visible:ring-foreground/20",
          headerClassName,
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {icon ? (
            <div
              className={cn(
                "flex size-4 shrink-0 items-center justify-center",
                onDark ? "text-background/70" : "text-muted",
              )}
            >
              {icon}
            </div>
          ) : null}

          <div className="min-w-0">
            <p
              className={cn(
                "text-xs font-semibold leading-snug tracking-tight",
                onDark ? "text-background" : "text-foreground",
              )}
            >
              {title}
            </p>
            {subtitle ? (
              <p
                className={cn(
                  "truncate text-[11px] leading-normal",
                  onDark ? "text-background/60" : "text-muted",
                )}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {badge}
          <svg
            className={cn(
              "h-4 w-4 shrink-0 transition-transform duration-200 ease-out",
              open ? "rotate-180" : "rotate-0",
              onDark ? "text-background/70" : "text-muted",
            )}
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 6l4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </button>

      {/* Smooth height-expanding content container */}
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              "border-t p-4 pt-3.5 transition-all duration-200",
              open
                ? "opacity-100 visible"
                : "opacity-0 invisible pointer-events-none",
              onDark ? "border-background/15" : "border-border/60",
              contentClassName,
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
