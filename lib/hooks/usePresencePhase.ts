"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";

export type PresencePhase =
  | "closed"
  | "opening"
  | "entered"
  | "settled"
  | "closing";

type PresenceAction =
  | { type: "open_instant" }
  | { type: "start_opening" }
  | { type: "enter" }
  | { type: "settle" }
  | { type: "start_closing" }
  | { type: "finish_closing" };

function presenceReducer(
  state: PresencePhase,
  action: PresenceAction,
): PresencePhase {
  switch (action.type) {
    case "open_instant":
      return "settled";
    case "start_opening":
      return "opening";
    case "enter":
      return state === "opening" ? "entered" : state;
    case "settle":
      return state === "entered" ? "settled" : state;
    case "start_closing":
      return state === "closed" ? "closed" : "closing";
    case "finish_closing":
      return state === "closing" ? "closed" : state;
  }
}

type UsePresencePhaseOptions = {
  durationMs: number;
  respectReducedMotion?: boolean;
};

/** Coordinates mount -> double-rAF enter -> settle -> delayed unmount transitions. */
export function usePresencePhase({
  durationMs,
  respectReducedMotion = false,
}: UsePresencePhaseOptions) {
  const [phase, dispatch] = useReducer(presenceReducer, "closed");
  const phaseRef = useRef<PresencePhase>(phase);
  const outerFrameRef = useRef<number>(0);
  const innerFrameRef = useRef<number>(0);
  const settleTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const clearPending = useCallback(() => {
    if (outerFrameRef.current !== 0) {
      window.cancelAnimationFrame(outerFrameRef.current);
      outerFrameRef.current = 0;
    }
    if (innerFrameRef.current !== 0) {
      window.cancelAnimationFrame(innerFrameRef.current);
      innerFrameRef.current = 0;
    }
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearPending, [clearPending]);

  const open = useCallback(() => {
    clearPending();

    const reduced =
      respectReducedMotion &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      dispatch({ type: "open_instant" });
      return;
    }

    dispatch({ type: "start_opening" });
    // Two rAFs ensure the initial closed styles commit and paint before transitioning to `entered`.
    outerFrameRef.current = window.requestAnimationFrame(() => {
      outerFrameRef.current = 0;
      innerFrameRef.current = window.requestAnimationFrame(() => {
        innerFrameRef.current = 0;
        dispatch({ type: "enter" });
        // Mark `settled` after the enter duration so callers can safely drop `overflow-hidden`.
        settleTimerRef.current = window.setTimeout(() => {
          settleTimerRef.current = null;
          dispatch({ type: "settle" });
        }, durationMs);
      });
    });
  }, [clearPending, durationMs, respectReducedMotion]);

  const close = useCallback(() => {
    clearPending();

    if (phaseRef.current === "closed") {
      return;
    }

    dispatch({ type: "start_closing" });
    const delay =
      respectReducedMotion &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : durationMs;

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      dispatch({ type: "finish_closing" });
    }, delay);
  }, [clearPending, durationMs, respectReducedMotion]);

  return {
    phase,
    isOpen: phase === "opening" || phase === "entered" || phase === "settled",
    isMounted: phase !== "closed",
    isEntered: phase === "entered" || phase === "settled",
    isSettled: phase === "settled",
    open,
    close,
  };
}
