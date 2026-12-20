"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type MouseEvent } from "react";

import { LoadingSpinner } from "@/components/primitives";
import { cn } from "@/lib/cn";
import type { FeedbackListFilter, FeedbackStatus } from "@/lib/feedback/types";

const TABS: { id: FeedbackListFilter; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "published", label: "Published" },
  { id: "archived", label: "Archived" },
  { id: "all", label: "All" },
];

type FeedbackFiltersProps = {
  current: FeedbackListFilter;
  counts: Record<FeedbackStatus, number>;
};

/** Returns true only for unmodified primary-button clicks so browser link shortcuts still work. */
function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/** Status filter tabs for /admin/feedback with instant optimistic highlight during server fetches. */
export function FeedbackFilters({ current, counts }: FeedbackFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticFilter, setOptimisticFilter] = useOptimistic(current);
  const all = counts.pending + counts.published + counts.archived;

  /** Switches filter inside a transition so the clicked pill highlights immediately while Supabase loads. */
  function handleFilterClick(
    event: MouseEvent<HTMLAnchorElement>,
    tabId: FeedbackListFilter,
    href: string,
  ) {
    if (!isPlainLeftClick(event)) {
      return;
    }

    event.preventDefault();

    if (tabId === optimisticFilter) {
      return;
    }

    startTransition(() => {
      setOptimisticFilter(tabId);
      router.push(href);
    });
  }

  return (
    <nav
      aria-label="Feedback status"
      aria-busy={isPending || undefined}
      className="flex flex-wrap gap-2"
    >
      {TABS.map((tab) => {
        const count =
          tab.id === "all" ? all : counts[tab.id as FeedbackStatus];
        const href =
          tab.id === "pending"
            ? "/admin/feedback"
            : `/admin/feedback?status=${tab.id}`;
        const selected = optimisticFilter === tab.id;
        const showSpinner = isPending && selected;

        return (
          <Link
            key={tab.id}
            href={href}
            aria-current={selected ? "page" : undefined}
            onClick={(event) => handleFilterClick(event, tab.id, href)}
            className={cn(
              "inline-flex min-h-10 items-center rounded-full border px-4 text-xs font-medium transition duration-150 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
              selected
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-surface text-muted hover:border-foreground/20 hover:text-foreground",
            )}
          >
            <span>{tab.label}</span>
            {/* Keep the count in flow (invisible while pending) so the pill width never shifts. */}
            <span
              className={cn(
                "ml-2 inline-grid min-w-3 place-items-center font-mono text-xs tabular-nums",
                selected ? "text-background/70" : "text-muted",
              )}
            >
              <span
                className={cn(
                  "col-start-1 row-start-1",
                  showSpinner && "invisible",
                )}
              >
                {count}
              </span>
              {showSpinner ? (
                <LoadingSpinner className="col-start-1 row-start-1 size-3" />
              ) : null}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
