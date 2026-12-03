"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

import { BrandMark } from "@/components/primitives";
import type { NavigationItem } from "@/content/types";
import { cn } from "@/lib/cn";
import { scrollToHashId } from "@/lib/scroll-to-hash";

type HeaderAction = {
  id: string;
  label: string;
  href: string;
};

type SiteHeaderProps = {
  brand: string;
  navigation: NavigationItem[];
  resume?: HeaderAction | null;
  utilities: HeaderAction[];
};

const focusRing =
  "focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function opensInNewTab(href: string) {
  return (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("/")
  );
}

function ActionLink({
  href,
  className,
  children,
  onClick,
}: {
  href: string;
  className: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const external = opensInNewTab(href);

  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  );
}

export function SiteHeader({
  brand,
  navigation,
  resume = null,
  utilities,
}: SiteHeaderProps) {
  const [menuMounted, setMenuMounted] = useState(false);
  const menuMountedRef = useRef(false);
  const [menuEntered, setMenuEntered] = useState(false);
  const [menuSettled, setMenuSettled] = useState(false);
  const menuCloseTimerRef = useRef<number | null>(null);
  const menuSettleTimerRef = useRef<number | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");
  const isNavigatingRef = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const showUtilities = Boolean(resume) || utilities.length > 0;

  const openMenu = useCallback(() => {
    if (menuCloseTimerRef.current !== null) {
      window.clearTimeout(menuCloseTimerRef.current);
      menuCloseTimerRef.current = null;
    }
    if (menuSettleTimerRef.current !== null) {
      window.clearTimeout(menuSettleTimerRef.current);
      menuSettleTimerRef.current = null;
    }
    setMenuMounted(true);
    setMenuSettled(false);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) {
      setMenuEntered(true);
      setMenuSettled(true);
      return;
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setMenuEntered(true);
      });
    });
    menuSettleTimerRef.current = window.setTimeout(() => {
      menuSettleTimerRef.current = null;
      setMenuSettled(true);
    }, 240);
  }, []);

  const closeMenu = useCallback(() => {
    if (menuSettleTimerRef.current !== null) {
      window.clearTimeout(menuSettleTimerRef.current);
      menuSettleTimerRef.current = null;
    }
    setMenuSettled(false);
    setMenuEntered(false);
    if (headerRef.current?.contains(document.activeElement)) {
      (document.activeElement as HTMLElement)?.blur();
    }
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const delay = reducedMotion ? 0 : 240;
    if (menuCloseTimerRef.current !== null) {
      window.clearTimeout(menuCloseTimerRef.current);
    }
    menuCloseTimerRef.current = window.setTimeout(() => {
      menuCloseTimerRef.current = null;
      setMenuMounted(false);
    }, delay);
  }, []);

  /** Home section links (`/#work`) must land on the section, not only `/`. */
  const onHomeSectionClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    if (!href.startsWith("/#")) {
      closeMenu();
      return;
    }

    const id = href.slice(2);
    closeMenu();
    setActiveSection(id);
    isNavigatingRef.current = true;

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    // Lock scroll-spy updates during the programmatic smooth scroll so intermediate sections
    // (e.g. Work when traveling to Skills) never cause jump/flicker. Unlocks automatically on scrollend.
    scrollTimeoutRef.current = setTimeout(() => {
      isNavigatingRef.current = false;
    }, 2500);

    if (window.location.pathname === "/") {
      event.preventDefault();
      window.history.pushState(null, "", href);
      scrollToHashId(id);
      return;
    }

    // Full navigation so the hash is applied after the homepage mounts.
    event.preventDefault();
    window.location.assign(href);
  };

  /** Clicking the brand logo or name returns to top smoothly. */
  const onBrandClick = (event: MouseEvent<HTMLAnchorElement>) => {
    closeMenu();

    if (window.location.pathname === "/") {
      event.preventDefault();

      if (window.location.hash) {
        window.history.pushState(null, "", "/");
      }

      setActiveSection("");

      isNavigatingRef.current = true;
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      scrollTimeoutRef.current = setTimeout(() => {
        isNavigatingRef.current = false;
      }, 2500);

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }
  };

  // Passive scroll spy for highlighting the active section anchor on the homepage
  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateActiveSection = () => {
      if (isNavigatingRef.current) {
        return;
      }

      if (window.location.pathname !== "/") {
        setActiveSection("");
        return;
      }

      const sectionIds = navigation.map((item) => item.id);
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

      // Top of page (Hero): no section anchor highlighted
      if (scrollY < 120) {
        setActiveSection("");
        return;
      }

      // Bottom-of-page check: highlight last section when scrolled far down and near footer
      if (scrollY > 300 && scrollY + windowHeight >= documentHeight - 60) {
        const lastId = sectionIds[sectionIds.length - 1];
        if (lastId) {
          setActiveSection(lastId);
          return;
        }
      }

      // Visual page sections in top-to-bottom scroll order, mapped to corresponding header nav IDs
      const pageSectionMappings: { sectionId: string; navId: string }[] = [
        { sectionId: "impact", navId: "impact" },
        { sectionId: "work", navId: "work" },
        { sectionId: "experience", navId: "experience" },
        { sectionId: "about", navId: "about" },
        { sectionId: "skills", navId: "skills" },
        { sectionId: "education", navId: "education" },
        { sectionId: "collaborators", navId: "" },
        { sectionId: "contact", navId: "contact" },
      ];

      // Cumulative reading threshold from top (~180px past header)
      const triggerY = 180;
      let currentNavId = "";

      for (const item of pageSectionMappings) {
        const el = document.getElementById(item.sectionId);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerY) {
          currentNavId = item.navId;
        }
      }

      setActiveSection(currentNavId);
    };

    const unlockNavigation = () => {
      if (isNavigatingRef.current) {
        isNavigatingRef.current = false;
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current);
        }
        updateActiveSection();
      }
    };

    // On initial mount, defer active section resolution to next frame
    const initFrame = window.requestAnimationFrame(() => {
      if (window.location.hash) {
        const hashId = window.location.hash.slice(1);
        if (navigation.some((item) => item.id === hashId)) {
          setActiveSection(hashId);
        } else {
          updateActiveSection();
        }
      } else {
        updateActiveSection();
      }
    });

    let rAFId = 0;
    const onScrollOrResize = () => {
      if (rAFId) return;
      rAFId = window.requestAnimationFrame(() => {
        rAFId = 0;
        updateActiveSection();
      });
    };

    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    window.addEventListener("scrollend", unlockNavigation);
    window.addEventListener("wheel", unlockNavigation, { passive: true });
    window.addEventListener("touchstart", unlockNavigation, { passive: true });
    window.addEventListener("touchmove", unlockNavigation, { passive: true });
    window.addEventListener("pointerdown", unlockNavigation, { passive: true });

    return () => {
      window.cancelAnimationFrame(initFrame);
      if (rAFId) {
        window.cancelAnimationFrame(rAFId);
      }
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scrollend", unlockNavigation);
      window.removeEventListener("wheel", unlockNavigation);
      window.removeEventListener("touchstart", unlockNavigation);
      window.removeEventListener("touchmove", unlockNavigation);
      window.removeEventListener("pointerdown", unlockNavigation);
    };
  }, [navigation]);

  useEffect(() => {
    menuMountedRef.current = menuMounted;
    document.body.style.overflow = menuMounted ? "hidden" : "";

    if (!menuMounted) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuMounted, closeMenu]);

  useEffect(() => {
    return () => {
      if (menuCloseTimerRef.current !== null) {
        window.clearTimeout(menuCloseTimerRef.current);
      }
      if (menuSettleTimerRef.current !== null) {
        window.clearTimeout(menuSettleTimerRef.current);
      }
    };
  }, []);

  // Below 1024px: keep header sticky and predictable everywhere across the
  // site, but smoothly slide it out of view exclusively while inside the pinned
  // case-study story to maximize vertical space for the phone frame and card.
  useEffect(() => {
    const compact = window.matchMedia("(max-width: 1023px)");
    let frame = 0;

    const inPinnedStory = () => {
      const stage = document.querySelector<HTMLElement>(
        '[data-motion="story-pin"]',
      );
      if (!stage) {
        return false;
      }
      const spacer = stage.closest<HTMLElement>(".pin-spacer") ?? stage;
      const rect = spacer.getBoundingClientRect();
      // True when the story section is currently active in viewport
      return rect.top <= 24 && rect.bottom >= 64;
    };

    const update = () => {
      frame = 0;
      if (!compact.matches) {
        setHeaderHidden(false);
        return;
      }

      const menuOpen = menuMountedRef.current;
      const keyboardFocusInside =
        headerRef.current?.contains(document.activeElement) &&
        document.activeElement?.matches(":focus-visible");

      if (menuOpen || keyboardFocusInside) {
        setHeaderHidden(false);
        return;
      }

      // Hide exclusively inside the mobile pinned case-study story
      setHeaderHidden(inPinnedStory());
    };

    const onScroll = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      if ((event.target as HTMLElement | null)?.matches(":focus-visible")) {
        setHeaderHidden(false);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    const header = headerRef.current;
    header?.addEventListener("focusin", onFocusIn as EventListener);

    return () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      header?.removeEventListener("focusin", onFocusIn as EventListener);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const onChange = () => {
      if (media.matches) {
        closeMenu();
      }
    };

    media.addEventListener("change", onChange);

    return () => media.removeEventListener("change", onChange);
  }, [closeMenu]);

  return (
    <header
      ref={headerRef}
      data-hidden={headerHidden ? "true" : "false"}
      className="sticky top-0 z-50 max-lg:transition-transform max-lg:duration-200 max-lg:ease-out max-lg:data-[hidden=true]:-translate-y-full motion-reduce:transition-none"
    >
      <div className="header-glass-fill pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto flex min-h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className={cn(
            "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-md tracking-tight md:gap-3",
            focusRing,
          )}
          aria-label={`${brand} — Software Engineer`}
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
                    focusRing,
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
                "ml-4 inline-flex min-h-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition-[transform,opacity] duration-150 [@media(hover:hover)]:hover:opacity-90 active:scale-[0.98] active:opacity-90 lg:ml-5",
                focusRing,
              )}
            >
              {resume.label}
            </ActionLink>
          ) : null}
        </nav>

        <div className="relative md:hidden">
          <button
            type="button"
            aria-expanded={menuEntered}
            aria-controls="mobile-navigation"
            aria-label={
              menuEntered ? "Close navigation menu" : "Open navigation menu"
            }
            onClick={() => {
              if (menuMounted && menuEntered) {
                closeMenu();
                return;
              }
              openMenu();
            }}
            className={cn(
              "inline-flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-lg text-foreground transition-opacity duration-150 [@media(hover:hover)]:hover:opacity-75 active:scale-95",
              focusRing,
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
                onClick={closeMenu}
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
                                "flex min-h-12 w-full touch-manipulation items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-[transform,background-color] duration-150 active:scale-[0.99] [@media(hover:hover)]:hover:bg-foreground/5 active:bg-foreground/5",
                                isActive
                                  ? "text-foreground bg-foreground/5"
                                  : "text-foreground/80 [@media(hover:hover)]:hover:text-foreground active:text-foreground",
                                focusRing,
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
                                onClick={closeMenu}
                                className={cn(
                                  "inline-flex min-h-12 w-full cursor-pointer touch-manipulation items-center justify-center rounded-xl bg-foreground px-6 text-sm font-medium text-background transition-[transform,opacity] duration-150 [@media(hover:hover)]:hover:opacity-90 active:scale-[0.98] active:opacity-90",
                                  focusRing,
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
                                    onClick={closeMenu}
                                    className={cn(
                                      "flex min-h-12 w-full touch-manipulation items-center justify-center rounded-xl border border-foreground/20 bg-background/35 px-3 text-sm font-medium text-foreground backdrop-blur-sm transition-[transform,background-color,border-color] duration-150 [@media(hover:hover)]:hover:border-foreground/25 [@media(hover:hover)]:hover:bg-background/90 active:scale-[0.98] active:border-foreground/25 active:bg-background/90",
                                      focusRing,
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
      </div>
    </header>
  );
}