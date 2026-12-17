"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef } from "react";

import {
  ASSISTANT_OPEN_EVENT,
  type AssistantOpenDetail,
} from "@/components/sections/case-study/ChapterAskButton";

import { SparkIcon } from "./AssistantIcons";
import { getActiveChapterScope } from "./assistant.logic";
import type { ChapterScope, DrawerPhase } from "./types";

const loadAssistantDrawer = () =>
  import("./AssistantDrawer").then((module) => module.AssistantDrawer);

const AssistantDrawer = dynamic(loadAssistantDrawer, {
  ssr: false,
  loading: () => null,
});

type ShellState = {
  hasOpened: boolean;
  drawerMounted: boolean;
  phase: DrawerPhase;
  chapterScope: ChapterScope | null;
};

type ShellAction =
  | { type: "open_general" }
  | { type: "open_scoped"; chapterScope: ChapterScope }
  | { type: "drawer_mounted" }
  | { type: "drawer_entered" }
  | { type: "start_closing" }
  | { type: "finish_closing" }
  | { type: "close_immediately" }
  | { type: "clear_scope" };

function shellReducer(state: ShellState, action: ShellAction): ShellState {
  switch (action.type) {
    case "open_general":
      return {
        ...state,
        hasOpened: true,
        phase: "opening",
        chapterScope: null,
      };
    case "open_scoped":
      return {
        ...state,
        hasOpened: true,
        phase: "opening",
        chapterScope: action.chapterScope,
      };
    case "drawer_mounted":
      return state.drawerMounted ? state : { ...state, drawerMounted: true };
    case "drawer_entered":
      return state.phase === "opening" ? { ...state, phase: "entered" } : state;
    case "start_closing":
      return state.phase === "closed" || state.phase === "closing"
        ? state
        : { ...state, phase: "closing" };
    case "finish_closing":
      return { ...state, phase: "closed" };
    case "close_immediately":
      return { ...state, phase: "closed" };
    case "clear_scope":
      return state.chapterScope === null
        ? state
        : { ...state, chapterScope: null };
  }
}

/** Floating trigger + chapter-event listener that lazily mounts the assistant drawer on demand. */
export function PortfolioAssistant() {
  const pathname = usePathname() || "/";
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const restoreFocusRef = useRef(false);

  const [state, dispatch] = useReducer(shellReducer, {
    hasOpened: false,
    drawerMounted: false,
    phase: "closed",
    chapterScope: null,
  });

  const phaseRef = useRef<DrawerPhase>(state.phase);

  useEffect(() => {
    phaseRef.current = state.phase;
  }, [state.phase]);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearCloseTimer();
    };
  }, [clearCloseTimer]);

  const handleTriggerOpen = useCallback(() => {
    clearCloseTimer();
    dispatch({ type: "open_general" });
  }, [clearCloseTimer]);

  const handleRequestClose = useCallback(() => {
    if (phaseRef.current === "closed" || phaseRef.current === "closing") {
      return;
    }

    dispatch({ type: "start_closing" });
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const isDesktop = window.matchMedia("(min-width: 640px)").matches;
    const delay = reducedMotion ? 0 : isDesktop ? 250 : 300;

    clearCloseTimer();
    restoreFocusRef.current = true;
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      dispatch({ type: "finish_closing" });
    }, delay);
  }, [clearCloseTimer]);

  useEffect(() => {
    if (state.phase === "closed" && restoreFocusRef.current) {
      restoreFocusRef.current = false;
      triggerRef.current?.focus();
    }
  }, [state.phase]);

  const handleCloseImmediately = useCallback(() => {
    clearCloseTimer();
    restoreFocusRef.current = false;
    dispatch({ type: "close_immediately" });
  }, [clearCloseTimer]);

  const handleDrawerMounted = useCallback(() => {
    dispatch({ type: "drawer_mounted" });
  }, []);

  const handleDrawerEntered = useCallback(() => {
    dispatch({ type: "drawer_entered" });
  }, []);

  const handleClearScope = useCallback(() => {
    dispatch({ type: "clear_scope" });
  }, []);

  useEffect(() => {
    const onExternalOpen = (event: Event) => {
      const detail = (event as CustomEvent<AssistantOpenDetail>).detail;
      clearCloseTimer();

      if (detail?.chapterId && detail.chapterTitle) {
        dispatch({
          type: "open_scoped",
          chapterScope: {
            chapterId: detail.chapterId,
            chapterTitle: detail.chapterTitle,
            chapterEyebrow: detail.chapterEyebrow ?? "Chapter",
            suggestedQuestions: Array.isArray(detail.suggestedQuestions)
              ? detail.suggestedQuestions
              : [],
            pathname,
          },
        });
        return;
      }

      dispatch({ type: "open_general" });
    };

    window.addEventListener(ASSISTANT_OPEN_EVENT, onExternalOpen);
    return () => {
      window.removeEventListener(ASSISTANT_OPEN_EVENT, onExternalOpen);
    };
  }, [clearCloseTimer, pathname]);

  const activeChapterScope = getActiveChapterScope(
    state.chapterScope,
    pathname,
  );
  const showTrigger = state.phase === "closed" || !state.drawerMounted;

  return (
    <div className="print:hidden">
      {showTrigger ? (
        <button
          ref={triggerRef}
          type="button"
          disabled={state.phase !== "closed"}
          onClick={handleTriggerOpen}
          onPointerEnter={() => void loadAssistantDrawer()}
          onFocus={() => void loadAssistantDrawer()}
          aria-haspopup="dialog"
          aria-expanded={state.phase !== "closed"}
          className="fixed right-4 bottom-4 z-40 inline-flex h-10 cursor-pointer touch-manipulation items-center gap-2 rounded-full border border-white/15 bg-foreground px-3.5 text-xs font-medium text-background shadow-[0_12px_32px_rgba(17,17,17,0.24)] ring-1 ring-black/15 transition duration-150 ease-out [@media(hover:hover)]:hover:border-white/30 [@media(hover:hover)]:hover:opacity-95 active:scale-95 active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none motion-reduce:active:scale-100 sm:right-6 sm:bottom-6 sm:h-11 sm:px-4 sm:text-sm"
        >
          <SparkIcon className="text-background/85" />
          <span>Ask AI</span>
        </button>
      ) : null}

      {state.hasOpened ? (
        <AssistantDrawer
          phase={state.phase}
          pathname={pathname}
          activeChapterScope={activeChapterScope}
          onMounted={handleDrawerMounted}
          onEntered={handleDrawerEntered}
          onRequestClose={handleRequestClose}
          onCloseImmediately={handleCloseImmediately}
          onClearChapterScope={handleClearScope}
        />
      ) : null}
    </div>
  );
}