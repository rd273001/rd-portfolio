"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition, type MouseEvent } from "react";

import { cn } from "@/lib/cn";

const ADMIN_NAV_ITEMS = [
  { href: "/admin/feedback", label: "Feedback" },
  { href: "/admin/resume", label: "Resume" },
  { href: "/admin/analytics", label: "Visitors" },
  { href: "/admin/job-prep", label: "Job Prep" },
] as const;

type AdminNavLinksProps = {
  className?: string;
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

/** Admin section navigation links with instant optimistic active state during route transitions. */
export function AdminNavLinks({ className }: AdminNavLinksProps) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticPathname, setOptimisticPathname] = useOptimistic(pathname);

  /** Updates the active admin link immediately while force-dynamic server routes load. */
  function handleNavClick(
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) {
    if (!isPlainLeftClick(event)) {
      return;
    }

    event.preventDefault();

    // Skip redundant navigation only when already on the exact path with no query filter to reset.
    if (
      optimisticPathname === href &&
      pathname === href &&
      window.location.search === ""
    ) {
      return;
    }

    startTransition(() => {
      setOptimisticPathname(href);
      router.push(href);
    });
  }

  return (
    <div
      aria-busy={isPending || undefined}
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-4",
        className,
      )}
    >
      {ADMIN_NAV_ITEMS.map((item) => {
        const active =
          optimisticPathname === item.href ||
          optimisticPathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={(event) => handleNavClick(event, item.href)}
            className={cn(
              "transition-[color,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
              active
                ? "font-semibold text-foreground underline decoration-foreground/50 underline-offset-4"
                : "font-medium text-muted hover:text-foreground",
              isPending && active && "opacity-70",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}