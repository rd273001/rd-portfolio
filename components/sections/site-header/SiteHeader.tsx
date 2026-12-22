"use client";

import Link from "next/link";
import { useRef } from "react";

import { BrandMark } from "@/components/primitives";
import { cn } from "@/lib/cn";
import { usePresencePhase } from "@/lib/hooks/usePresencePhase";

import { ActionLink } from "./ActionLink";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { headerFocusRing, type SiteHeaderProps } from "./types";
import { useHeaderScrollBehavior } from "./useHeaderScrollBehavior";

/** Sticky site header with desktop anchor navigation and mobile glass drawer. */
export function SiteHeader({
  brand,
  navigation,
  resume = null,
  utilities,
}: SiteHeaderProps) {
  const {
    isMounted: menuMounted,
    isEntered: menuEntered,
    isSettled: menuSettled,
    open: openMenu,
    close: closePresence,
  } = usePresencePhase({ durationMs: 240, respectReducedMotion: true });
  const headerRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  const {
    headerHidden,
    activeSection,
    closeMenu,
    onHomeSectionClick,
    onBrandClick,
  } = useHeaderScrollBehavior({
    headerRef,
    menuTriggerRef,
    navigation,
    menuMounted,
    closePresence,
  });

  return (
    <header
      ref={headerRef}
      data-hidden={headerHidden ? "true" : "false"}
      className="sticky top-0 z-50 max-lg:transition-[translate] max-lg:duration-200 max-lg:ease-out max-lg:data-[hidden=true]:-translate-y-full motion-reduce:transition-none"
    >
      <div
        className="header-glass-fill pointer-events-none absolute inset-0"
        aria-hidden
      />
      <div className="relative mx-auto flex min-h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className={cn(
            "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-md tracking-tight md:gap-3",
            headerFocusRing,
          )}
          onClick={onBrandClick}
        >
          <BrandMark className="md:size-9" />
          <div className="flex flex-col justify-center gap-0.5 text-left">
            <span className="text-[15px] font-semibold leading-tight tracking-tight text-foreground md:text-[17px]">
              {brand}
            </span>
            <span className="text-[11px] font-normal leading-tight tracking-[0.03em] text-muted">
              Software Engineer
            </span>
          </div>
        </Link>

        <nav
          className="hidden items-center md:flex"
          aria-label="Primary navigation"
        >
          <div className="flex items-center gap-3 lg:gap-5">
            {navigation.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(event) => onHomeSectionClick(event, item.href)}
                  className={cn(
                    "relative py-1.5 text-sm font-medium transition-colors duration-150",
                    isActive
                      ? "text-foreground"
                      : "text-muted [@media(hover:hover)]:hover:text-foreground",
                    headerFocusRing,
                  )}
                  aria-current={isActive ? "location" : undefined}
                >
                  <span>{item.label}</span>
                  {isActive ? (
                    <span
                      className="absolute -bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-foreground"
                      aria-hidden="true"
                    />
                  ) : null}
                </a>
              );
            })}
          </div>
          {resume ? (
            <ActionLink
              href={resume.href}
              className={cn(
                "ml-4 inline-flex min-h-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition-[scale,opacity] duration-150 [@media(hover:hover)]:hover:opacity-90 active:scale-[0.98] active:opacity-90 lg:ml-5",
                headerFocusRing,
              )}
            >
              {resume.label}
            </ActionLink>
          ) : null}
        </nav>

        <MobileNavDrawer
          navigation={navigation}
          activeSection={activeSection}
          resume={resume}
          utilities={utilities}
          triggerRef={menuTriggerRef}
          menuMounted={menuMounted}
          menuEntered={menuEntered}
          menuSettled={menuSettled}
          onOpenMenu={openMenu}
          onCloseMenu={closeMenu}
          onHomeSectionClick={onHomeSectionClick}
        />
      </div>
    </header>
  );
}