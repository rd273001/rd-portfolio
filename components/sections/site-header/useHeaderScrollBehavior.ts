"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from "react";

import type { NavigationItem } from "@/content/types";
import { scrollToHashId } from "@/lib/scroll-to-hash";

type UseHeaderScrollBehaviorOptions = {
  headerRef: RefObject<HTMLElement | null>;
  menuTriggerRef: RefObject<HTMLButtonElement | null>;
  navigation: NavigationItem[];
  menuMounted: boolean;
  closePresence: () => void;
};

/** Manages homepage scroll-spy highlighting, mobile pinned-story header hiding, drawer scroll-lock, and hash navigation. */
export function useHeaderScrollBehavior({
  headerRef,
  menuTriggerRef,
  navigation,
  menuMounted,
  closePresence,
}: UseHeaderScrollBehaviorOptions) {
  const menuMountedRef = useRef(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");
  const isNavigatingRef = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  /** Closes the mobile drawer, optionally restoring focus to its toggle button on Escape. */
  const closeMenu = useCallback(
    (options?: { restoreFocus?: boolean }) => {
      closePresence();
      if (options?.restoreFocus) {
        menuTriggerRef.current?.focus();
        return;
      }
      if (headerRef.current?.contains(document.activeElement)) {
        (document.activeElement as HTMLElement)?.blur();
      }
    },
    [closePresence, headerRef, menuTriggerRef],
  );

  /** Handles homepage section anchor clicks smoothly without leaving stale scroll-spy locks. */
  const onHomeSectionClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, href: string) => {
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
      // Lock scroll-spy updates during smooth scroll so intermediate sections
      // never cause active-dot flicker; unlocks automatically on user input or scrollend.
      scrollTimeoutRef.current = setTimeout(() => {
        isNavigatingRef.current = false;
      }, 2500);

      if (window.location.pathname === "/") {
        event.preventDefault();
        window.history.pushState(null, "", href);
        scrollToHashId(id);
        return;
      }

      // Full navigation ensures the target section hash applies after / mounts.
      event.preventDefault();
      window.location.assign(href);
    },
    [closeMenu],
  );

  /** Scrolls smoothly to top (respecting reduced motion) when clicking the brand on /. */
  const onBrandClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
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
    },
    [closeMenu],
  );

  // Passive scroll-spy for highlighting the active homepage section anchor.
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

      if (scrollY < 120) {
        setActiveSection("");
        return;
      }

      if (scrollY > 300 && scrollY + windowHeight >= documentHeight - 60) {
        const lastId = sectionIds[sectionIds.length - 1];
        if (lastId) {
          setActiveSection(lastId);
          return;
        }
      }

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
        closeMenu({ restoreFocus: true });
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuMounted, closeMenu]);

  // Below 1024px: slide the sticky header out only while inside the pinned
  // case-study story to maximize vertical room for the phone frame and card.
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
  }, [headerRef]);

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

  return {
    headerHidden,
    activeSection,
    closeMenu,
    onHomeSectionClick,
    onBrandClick,
  };
}