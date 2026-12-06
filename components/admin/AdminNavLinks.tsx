"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";

const ADMIN_NAV_ITEMS = [
  { href: "/admin/feedback", label: "Feedback" },
  { href: "/admin/analytics", label: "Visitors" },
  { href: "/admin/job-prep", label: "Job Prep" },
] as const;

type AdminNavLinksProps = {
  className?: string;
};

export function AdminNavLinks({ className }: AdminNavLinksProps) {
  const pathname = usePathname() || "";

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-4", className)}>
      {ADMIN_NAV_ITEMS.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
              active
                ? "font-semibold text-foreground underline decoration-foreground/50 underline-offset-4"
                : "font-medium text-muted hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
