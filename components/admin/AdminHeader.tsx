import Link from "next/link";

import { BrandMark } from "@/components/primitives";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";

import { signOutAdmin } from "@/app/admin/login/actions";

import { ActionSubmitButton } from "./ActionSubmitButton";
import { SignOutIcon } from "./AdminIcons";

type AdminHeaderProps = {
  email: string | null;
};

const brandFocus =
  "focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function AdminHeader({ email }: AdminHeaderProps) {
  return (
    <header className="border-b border-border bg-background print:hidden">
      <div className="mx-auto flex min-h-14 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
          <Link
            href={email ? "/admin/feedback" : "/admin/login"}
            aria-label={`${site.name}, Admin`}
            className={cn(
              "inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-md",
              brandFocus,
            )}
          >
            <BrandMark className="size-8 md:size-8" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-foreground">
                {site.name}
              </span>
              <span className="block truncate font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                Admin
              </span>
            </span>
          </Link>

          {email ? (
            <nav
              aria-label="Admin sections"
              className="hidden items-center gap-4 border-l border-border pl-4 text-xs font-medium sm:flex"
            >
              <Link
                href="/admin/feedback"
                className="text-muted transition-colors hover:text-foreground"
              >
                Feedback
              </Link>
              <Link
                href="/admin/job-prep"
                className="text-muted transition-colors hover:text-foreground"
              >
                Job Prep
              </Link>
            </nav>
          ) : null}
        </div>

        {email ? (
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="hidden text-xs font-medium text-muted underline decoration-border underline-offset-4 transition-colors hover:text-foreground sm:inline"
            >
              Back to portfolio
            </Link>
            <span aria-hidden="true" className="hidden text-border sm:inline">
              ·
            </span>
            <p className="hidden max-w-44 truncate text-xs text-muted sm:block sm:max-w-none sm:text-sm">
              {email}
            </p>
            <form action={signOutAdmin}>
              <ActionSubmitButton
                busyLabel="Signing out…"
                className="gap-2 px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm"
              >
                <SignOutIcon />
                Sign out
              </ActionSubmitButton>
            </form>
          </div>
        ) : null}
      </div>

      {email ? (
        <nav
          aria-label="Mobile admin navigation"
          className="border-t border-border/60 bg-surface/60 sm:hidden"
        >
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-2 text-xs font-medium">
            <div className="flex items-center gap-4">
              <Link
                href="/admin/feedback"
                className="text-muted transition-colors hover:text-foreground"
              >
                Feedback
              </Link>
              <Link
                href="/admin/job-prep"
                className="text-muted transition-colors hover:text-foreground"
              >
                Job Prep
              </Link>
            </div>
            <Link
              href="/"
              className="text-muted underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
            >
              Back to portfolio
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}