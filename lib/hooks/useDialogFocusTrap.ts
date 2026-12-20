"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

const FOCUSABLE_SELECTOR =
  "a[href], button:not([disabled]), input:not([disabled]):not([type='hidden']), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])";

type UseDialogFocusTrapOptions = {
  dialogRef: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  onEscape?: () => void;
  escapeDisabled?: boolean;
};

/** Manages animated modal exit state and cleans up the pending close timer on unmount. */
export function useDialogClose(onClose: () => void, exitMs = 180) {
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  /** Starts the exit animation once and invokes onClose after exitMs elapses. */
  const beginClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(onClose, exitMs);
  }, [exitMs, onClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  return { closing, beginClose };
}

/** Locks body scroll, traps Tab focus inside dialogRef, handles Escape, and restores focus on unmount. */
export function useDialogFocusTrap({
  dialogRef,
  initialFocusRef,
  onEscape,
  escapeDisabled = false,
}: UseDialogFocusTrapOptions) {
  // Keep scroll-lock and initial/restored focus in a mount-only effect so toggling
  // escapeDisabled (e.g. during form submit) never steals focus or overwrites previouslyFocused.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    initialFocusRef?.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [initialFocusRef]);

  useEffect(() => {
    /** Handles Escape dismissal and cycles Tab/Shift+Tab focus within the dialog bounds. */
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (!escapeDisabled && onEscape) {
          event.preventDefault();
          onEscape();
        }
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable =
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [dialogRef, escapeDisabled, onEscape]);
}
