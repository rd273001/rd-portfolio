"use client";

import type { MouseEvent, RefObject } from "react";

import type { NavigationItem } from "@/content/types";
import { cn } from "@/lib/cn";

import { ActionLink } from "./ActionLink";
import { headerFocusRing, type HeaderAction } from "./types";

type MobileNavDrawerProps = {
  navigation: NavigationItem[];
  activeSection: string;
  resume?: HeaderAction | null;
  utilities: HeaderAction[];
  triggerRef: RefObject<HTMLButtonElement | null>;
  menuMounted: boolean;
  menuEntered: boolean;
  menuSettled: boolean;
  onOpenMenu: () => void;
  onCloseMenu: () => void;
  onHomeSectionClick: (
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => void;
};

/** Hamburger toggle and glassmorphic dropdown navigation drawer for mobile viewports. */
export function MobileNavDrawer({
  navigation,
  activeSection,
  resume = null,
  utilities,
  triggerRef,
  menuMounted,
  menuEntered,
  menuSettled,
  onOpenMenu,
  onCloseMenu,
  onHomeSectionClick,
}: MobileNavDrawerProps) {
  const showUtilities = Boolean(resume) || utilities.length > 0;

  return (
    <div className="relative md:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={menuEntered}
        aria-controls="mobile-navigation"
        aria-label={
          menuEntered ? "Close navigation menu" : "Open navigation menu"
        }
        onClick={() => {
          if (menuMounted && menuEntered) {
            onCloseMenu();
            return;
          }
          onOpenMenu();
        }}
        className={cn(
          "inline-flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-lg text-foreground transition-opacity duration-150 [@media(hover:hover)]:hover:opacity-75 active:scale-95",
          headerFocusRing,
        )}
      >
        <div
          className="relative flex size-5 items-center justify-center"
          aria-hidden="true"
        >
          <span
            className={cn(
              "absolute h-0.5 w-5 rounded-full bg-current transition-all duration-200 ease-out",
              menuEntered ? "translate-y-0 rotate-45" : "-translate-y-1.5",
            )}
          />
          <span
            className={cn(
              "absolute h-0.5 w-5 rounded-full bg-current transition-all duration-150 ease-out",
              menuEntered
                ? "translate-y-0 scale-x-0 opacity-0"
                : "translate-y-0",
            )}
          />
          <span
            className={cn(
              "absolute h-0.5 w-5 rounded-full bg-current transition-all duration-200 ease-out",
              menuEntered ? "translate-y-0 -rotate-45" : "translate-y-1.5",
            )}
          />
        </div>
      </button>

      {menuMounted ? (
        <div className="fixed inset-x-0 top-16 z-40">
          <button
            type="button"
            aria-label="Dismiss navigation"
            className={cn(
              "mobile-menu-overlay fixed inset-0 top-16 z-0 transition-opacity duration-200 ease-out motion-reduce:transition-none",
              menuEntered ? "opacity-100" : "opacity-0",
            )}
            onClick={onCloseMenu}
          />
          <div
            className={cn(
              "relative z-10 mx-3 mt-3 grid transition-[grid-template-rows] duration-240 ease-in-out motion-reduce:transition-none",
              menuEntered ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              !menuEntered && "pointer-events-none",
            )}
          >
            <div
              className={cn(
                "min-h-0 rounded-2xl",
                !(menuEntered && menuSettled) && "overflow-hidden",
              )}
            >
              <nav
                id="mobile-navigation"
                className="mobile-menu-glass max-h-[calc(100dvh-5.5rem)] rounded-2xl"
                aria-label="Mobile navigation"
              >
                <div className="overflow-y-auto px-3 pb-6 pt-3">
                  <div className="mx-auto flex max-w-5xl flex-col items-stretch gap-1">
                    {navigation.map((item) => {
                      const isActive = activeSection === item.id;
                      return (
                        <a
                          key={item.id}
                          href={item.href}
                          className={cn(
                            "flex min-h-12 w-full touch-manipulation items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-[scale,background-color] duration-150 active:scale-[0.99] [@media(hover:hover)]:hover:bg-foreground/5 active:bg-foreground/5",
                            isActive
                              ? "bg-foreground/5 text-foreground"
                              : "text-foreground/80 [@media(hover:hover)]:hover:text-foreground active:text-foreground",
                            headerFocusRing,
                          )}
                          onClick={(event) =>
                            onHomeSectionClick(event, item.href)
                          }
                          aria-current={isActive ? "location" : undefined}
                        >
                          <span>{item.label}</span>
                          {isActive ? (
                            <span
                              className="size-1.5 rounded-full bg-foreground"
                              aria-hidden="true"
                            />
                          ) : null}
                        </a>
                      );
                    })}
                    {showUtilities ? (
                      <div
                        className="mt-3 border-t border-border pt-3"
                        role="group"
                        aria-label="Professional links"
                      >
                        {resume ? (
                          <ActionLink
                            href={resume.href}
                            onClick={onCloseMenu}
                            className={cn(
                              "inline-flex min-h-12 w-full cursor-pointer touch-manipulation items-center justify-center rounded-xl bg-foreground px-6 text-sm font-medium text-background transition-[scale,opacity] duration-150 [@media(hover:hover)]:hover:opacity-90 active:scale-[0.98] active:opacity-90",
                              headerFocusRing,
                            )}
                          >
                            {resume.label}
                          </ActionLink>
                        ) : null}
                        {utilities.length > 0 ? (
                          <div
                            className={cn(
                              "grid gap-2",
                              resume ? "mt-2" : undefined,
                              utilities.length > 1
                                ? "grid-cols-2"
                                : "grid-cols-1",
                            )}
                          >
                            {utilities.map((item) => (
                              <ActionLink
                                key={item.id}
                                href={item.href}
                                onClick={onCloseMenu}
                                className={cn(
                                  "flex min-h-12 w-full touch-manipulation items-center justify-center rounded-xl border border-foreground/20 bg-background/35 px-3 text-sm font-medium text-foreground backdrop-blur-sm transition-[scale,background-color,border-color] duration-150 [@media(hover:hover)]:hover:border-foreground/25 [@media(hover:hover)]:hover:bg-background/90 active:scale-[0.98] active:border-foreground/25 active:bg-background/90",
                                  headerFocusRing,
                                )}
                              >
                                {item.label}
                              </ActionLink>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              </nav>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}