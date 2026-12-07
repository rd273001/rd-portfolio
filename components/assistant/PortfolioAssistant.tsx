"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import {
  ASSISTANT_OPEN_EVENT,
  type AssistantOpenDetail,
} from "@/components/sections/case-study/ChapterAskButton";
import { AI_LIMITS } from "@/lib/ai/config";
import type { ResolvedEvidence } from "@/lib/ai/context/portfolioFacts";
import { cn } from "@/lib/cn";

import { getAssistantSuggestions } from "./assistantSuggestions";

type ChapterScope = {
  chapterId: string;
  chapterTitle: string;
  chapterEyebrow: string;
  suggestedQuestions: string[];
  pathname: string;
};

type MessageItem =
  | {
    id: string;
    role: "user";
    text: string;
  }
  | {
    id: string;
    role: "assistant";
    text: string;
    evidence: ResolvedEvidence[];
    followUps: string[];
    outOfScope?: boolean;
    error?: boolean;
    cancelled?: boolean;
    retryQuestion?: string;
  };

function SparkIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={cn("h-4 w-4 shrink-0", className)}
    >
      <path
        d="M10 2.5L11.8 7.5L16.8 9.3L11.8 11.1L10 16.1L8.2 11.1L3.2 9.3L8.2 7.5L10 2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={cn("h-4 w-4", className)}
    >
      <path
        d="M5.5 5.5L14.5 14.5M14.5 5.5L5.5 14.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SendIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={cn("h-4 w-4", className)}
    >
      <path
        d="M4.5 10H15.5M15.5 10L11 5.5M15.5 10L11 14.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StopIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={cn("h-5 w-5", className)}
    >
      <circle cx="10" cy="10" r="8" className="fill-red-600" />
      <rect x="7" y="7" width="6" height="6" rx="1.2" className="fill-white" />
    </svg>
  );
}

function RetryIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={cn("h-3.5 w-3.5 shrink-0", className)}
    >
      <path
        d="M15.5 10A5.5 5.5 0 1 1 13.85 6.07L15.5 7.75M15.5 4.25V7.75H12"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function buildCompletedHistory(
  items: MessageItem[],
): Array<{ role: "user" | "assistant"; text: string }> {
  const completed: Array<{ role: "user" | "assistant"; text: string }> = [];

  for (let i = 0; i < items.length; i += 1) {
    const current = items[i];
    if (current.role === "assistant" && current.error) {
      continue;
    }
    const next = items[i + 1];
    if (current.role === "user" && next?.role === "assistant" && next.error) {
      continue;
    }
    completed.push({ role: current.role, text: current.text });
  }

  return completed.slice(-AI_LIMITS.maxPublicHistoryTurns);
}

const LOADING_STEPS = [
  "Checking verified portfolio facts...",
  "Cross-checking metrics & evidence...",
  "Formatting grounded answer...",
] as const;

function AssistantLoadingBubble({ onStop }: { onStop: () => void }) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStepIndex(1), 1600);
    const t2 = window.setTimeout(() => setStepIndex(2), 3800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-2.5 rounded-2xl border border-neutral-200 bg-neutral-50 px-3.5 py-3"
    >
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-neutral-600">
        <div className="flex min-w-0 items-center gap-2">
          <SparkIcon className="h-3.5 w-3.5 animate-pulse text-neutral-500 motion-reduce:animate-none" />
          <span className="truncate">{LOADING_STEPS[stepIndex]}</span>
        </div>
        <button
          type="button"
          onClick={onStop}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-neutral-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          <StopIcon className="h-3.5 w-3.5" />
          <span>Stop</span>
        </button>
      </div>
      <div className="space-y-1.5" aria-hidden="true">
        <div className="h-2.5 w-[92%] animate-pulse rounded-full bg-neutral-200/80 motion-reduce:animate-none" />
        <div className="h-2.5 w-[78%] animate-pulse rounded-full bg-neutral-200/70 [animation-delay:150ms] motion-reduce:animate-none" />
        <div className="h-2.5 w-[54%] animate-pulse rounded-full bg-neutral-200/60 [animation-delay:300ms] motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function PortfolioAssistant() {
  const pathname = usePathname() || "/";
  const headingId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(0);

  const [open, setOpen] = useState(false);
  const [entered, setEntered] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [chapterScope, setChapterScope] = useState<ChapterScope | null>(null);

  const activeChapterScope =
    chapterScope && chapterScope.pathname === pathname ? chapterScope : null;
  const suggestions = getAssistantSuggestions(pathname);

  const openDrawer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setEntered(true);
      });
    });
  }, []);

  const closeDrawer = useCallback(() => {
    setEntered(false);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const isDesktop = window.matchMedia("(min-width: 640px)").matches;
    const delay = reducedMotion ? 0 : isDesktop ? 250 : 300;

    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setOpen(false);
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }, delay);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
      if (abortControllerRef.current !== null) {
        const controller = abortControllerRef.current;
        abortControllerRef.current = null;
        controller.abort();
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    // Only auto-focus the text input on fine-pointer/desktop devices so opening
    // the sheet on mobile doesn't force-open the virtual keyboard and jump the viewport.
    const isDesktopPointer = window.matchMedia("(pointer: fine)").matches;
    const focusTimer = isDesktopPointer
      ? window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60)
      : null;

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (focusTimer !== null) {
        window.clearTimeout(focusTimer);
      }
      document.body.style.overflow = previousOverflow;
    };
  }, [open, closeDrawer]);

  useEffect(() => {
    const onExternalOpen = (event: Event) => {
      const detail = (event as CustomEvent<AssistantOpenDetail>).detail;
      if (detail?.chapterId && detail.chapterTitle) {
        setChapterScope({
          chapterId: detail.chapterId,
          chapterTitle: detail.chapterTitle,
          chapterEyebrow: detail.chapterEyebrow ?? "Chapter",
          suggestedQuestions: Array.isArray(detail.suggestedQuestions)
            ? detail.suggestedQuestions
            : [],
          pathname,
        });
      } else {
        setChapterScope(null);
      }
      openDrawer();
    };

    window.addEventListener(ASSISTANT_OPEN_EVENT, onExternalOpen);
    return () => {
      window.removeEventListener(ASSISTANT_OPEN_EVENT, onExternalOpen);
    };
  }, [openDrawer, pathname]);

  useEffect(() => {
    if (open && messages.length > 0) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [open, messages, loading]);

  // Auto-resize textarea between 1 line (40px) and 4 lines (~100px), then scroll vertically.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) {
      return;
    }
    const maxHeight = 100; // 4 lines * 20px + 20px vertical padding
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(nextHeight, 40)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [input, open]);

  function stopGeneration() {
    const controller = abortControllerRef.current;
    if (!controller) {
      return;
    }
    controller.abort();
  }

  async function runAssistantRequest(
    question: string,
    historyPayload: Array<{ role: "user" | "assistant"; text: string }>,
  ) {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          question,
          pathname,
          ...(activeChapterScope
            ? { chapterId: activeChapterScope.chapterId }
            : {}),
          history: historyPayload,
        }),
      });

      if (abortControllerRef.current !== controller) {
        return;
      }

      const payload = (await response.json().catch(() => ({}))) as {
        answer?: string;
        evidence?: ResolvedEvidence[];
        followUps?: string[];
        outOfScope?: boolean;
        error?: string;
        code?: string;
      };

      if (!response.ok) {
        const message =
          payload.error ||
          "Could not get an answer right now. Please try again shortly.";
        const errorMsg: MessageItem = {
          id: `assistant-${++nextIdRef.current}`,
          role: "assistant",
          text: message,
          evidence: [],
          followUps: [],
          error: true,
          retryQuestion: question,
        };
        setMessages((prev) => [...prev, errorMsg]);
        return;
      }

      const assistantMsg: MessageItem = {
        id: `assistant-${++nextIdRef.current}`,
        role: "assistant",
        text: payload.answer ?? "",
        evidence: Array.isArray(payload.evidence) ? payload.evidence : [],
        followUps: Array.isArray(payload.followUps) ? payload.followUps : [],
        outOfScope: Boolean(payload.outOfScope),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      if (abortControllerRef.current !== controller) {
        return;
      }

      if (controller.signal.aborted) {
        const stoppedMsg: MessageItem = {
          id: `assistant-${++nextIdRef.current}`,
          role: "assistant",
          text: "Generation stopped.",
          evidence: [],
          followUps: [],
          error: true,
          cancelled: true,
          retryQuestion: question,
        };
        setMessages((prev) => [...prev, stoppedMsg]);
        return;
      }

      const networkErrorMsg: MessageItem = {
        id: `assistant-${++nextIdRef.current}`,
        role: "assistant",
        text: "Network error while reaching the assistant. Please check your connection and try again.",
        evidence: [],
        followUps: [],
        error: true,
        retryQuestion: question,
      };
      setMessages((prev) => [...prev, networkErrorMsg]);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setLoading(false);
      }
    }
  }

  async function askQuestion(rawText: string) {
    const question = rawText.trim();
    if (!question || loading) {
      return;
    }

    setInput("");

    const userMsg: MessageItem = {
      id: `user-${++nextIdRef.current}`,
      role: "user",
      text: question,
    };

    const historyPayload = buildCompletedHistory(messages);
    setMessages((prev) => [...prev, userMsg]);
    await runAssistantRequest(question, historyPayload);
  }

  async function retryTurn(errorMessageId: string, rawRetryQuestion?: string) {
    const question = rawRetryQuestion?.trim();
    if (!question || loading) {
      return;
    }

    const errorIdx = messages.findIndex((msg) => msg.id === errorMessageId);
    if (errorIdx === -1) {
      await askQuestion(question);
      return;
    }

    const isLatestTurn = errorIdx === messages.length - 1;
    if (isLatestTurn) {
      const priorMessages = messages.slice(0, Math.max(0, errorIdx - 1));
      const historyPayload = buildCompletedHistory(priorMessages);
      setMessages((prev) => prev.filter((msg) => msg.id !== errorMessageId));
      await runAssistantRequest(question, historyPayload);
      return;
    }

    const pairedUserId =
      errorIdx > 0 &&
      messages[errorIdx - 1]?.role === "user" &&
      messages[errorIdx - 1]?.text === question
        ? messages[errorIdx - 1]?.id
        : null;

    const remaining = messages.filter(
      (msg) => msg.id !== errorMessageId && msg.id !== pairedUserId,
    );
    const historyPayload = buildCompletedHistory(remaining);
    const freshUserMsg: MessageItem = {
      id: `user-${++nextIdRef.current}`,
      role: "user",
      text: question,
    };

    setMessages([...remaining, freshUserMsg]);
    await runAssistantRequest(question, historyPayload);
  }

  function selectPrompt(question: string) {
    setInput(question);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void askQuestion(input);
  }

  return (
    <div className="print:hidden">
      {!open ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            setChapterScope(null);
            openDrawer();
          }}
          aria-haspopup="dialog"
          aria-expanded={false}
          className="fixed right-4 bottom-4 z-40 inline-flex h-10 cursor-pointer touch-manipulation items-center gap-2 rounded-full border border-white/15 bg-foreground px-3.5 text-xs font-medium text-background shadow-[0_12px_32px_rgba(17,17,17,0.24)] ring-1 ring-black/15 transition duration-150 ease-out [@media(hover:hover)]:hover:border-white/30 [@media(hover:hover)]:hover:opacity-95 active:scale-95 active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none motion-reduce:active:scale-100 sm:right-6 sm:bottom-6 sm:h-11 sm:px-4 sm:text-sm"
        >
          <SparkIcon className="text-background/85" />
          <span>Ask AI</span>
        </button>
      ) : null}

      {open ? (
        <div
          className="fixed inset-x-0 top-0 z-50 flex h-dvh items-end justify-end sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeDrawer();
            }
          }}
        >
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className={cn(
              "fixed inset-x-0 top-0 -z-10 h-lvh bg-neutral-950/25 backdrop-blur-[1.4px] transition-opacity duration-300 ease-out motion-reduce:transition-none sm:duration-250",
              entered ? "opacity-100" : "opacity-0",
            )}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            className={cn(
              "flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-neutral-200 bg-white text-neutral-950 shadow-[0_18px_48px_rgba(17,17,17,0.16)] will-change-[translate,scale,opacity] transition-[translate,scale,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none motion-reduce:transform-none sm:max-h-[min(640px,calc(100dvh-2.5rem))] sm:max-w-105 sm:rounded-2xl sm:duration-250 sm:ease-out",
              entered
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-full opacity-100 sm:translate-y-3 sm:scale-[0.95] sm:opacity-0",
            )}
          >
            <header className="flex items-start justify-between gap-3 border-b border-neutral-200 px-5 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <SparkIcon className="text-neutral-700" />
                  <h2
                    id={headingId}
                    className="text-sm font-semibold tracking-tight text-neutral-950"
                  >
                    Portfolio Assistant
                  </h2>
                </div>
                <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-tight text-neutral-500 sm:text-[11px] sm:tracking-wide">
                  {suggestions.contextLabel} • Verified facts only
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {messages.length > 0 || loading ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (abortControllerRef.current !== null) {
                        const controller = abortControllerRef.current;
                        abortControllerRef.current = null;
                        controller.abort();
                      }
                      setLoading(false);
                      setMessages([]);
                      setChapterScope(null);
                    }}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
                  >
                    Clear
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close portfolio assistant"
                  className="-mr-1 inline-flex h-10 w-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 transition duration-150 hover:border-[#a3a3a3] hover:bg-neutral-100 hover:text-neutral-950 active:scale-95 active:border-[#a3a3a3] active:bg-neutral-200 active:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 motion-reduce:transition-none motion-reduce:active:scale-100 sm:h-8 sm:w-8"
                >
                  <CloseIcon />
                </button>
              </div>
            </header>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {activeChapterScope ? (
                <div className="flex items-center justify-between gap-3 border-l-2 border-neutral-300 py-0.5 pl-2">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-500">
                      {activeChapterScope.chapterEyebrow}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-medium leading-4 text-neutral-900">
                      {activeChapterScope.chapterTitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChapterScope(null)}
                    aria-label="Clear focused chapter context"
                    className="shrink-0 cursor-pointer touch-manipulation rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-600 will-change-[scale] transition-[scale,background-color,border-color,color] duration-200 ease-out [@media(hover:hover)]:hover:border-[#a3a3a3] [@media(hover:hover)]:hover:text-neutral-950 active:scale-95 active:border-[#a3a3a3] active:bg-neutral-100 active:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 motion-reduce:transition-none motion-reduce:active:scale-100"
                  >
                    Clear scope
                  </button>
                </div>
              ) : null}

              {messages.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-xs leading-5 text-neutral-600">
                    Ask about Ravi&apos;s production apps, Android Dynamic Feature
                    Module architecture, performance benchmarks, or Next.js work.
                    Every answer is grounded strictly in verified portfolio data.
                  </p>
                  <div>
                    <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-500">
                      {activeChapterScope
                        ? "Suggested for this chapter"
                        : "Suggested for this page"}
                    </p>
                    <div className="flex flex-col gap-2">
                      {(activeChapterScope &&
                      activeChapterScope.suggestedQuestions.length > 0
                        ? activeChapterScope.suggestedQuestions
                        : suggestions.questions
                      ).map((question) => (
                        <button
                          key={question}
                          type="button"
                          disabled={loading}
                          onClick={() => selectPrompt(question)}
                          className="group flex w-full cursor-pointer touch-manipulation items-center justify-between gap-2.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-left text-xs font-medium leading-5 text-neutral-800 shadow-2xs will-change-[scale] transition-[scale,border-color,background-color] duration-150 ease-out [@media(hover:hover)]:hover:border-[#a3a3a3] [@media(hover:hover)]:hover:bg-neutral-50/70 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:scale-100"
                        >
                          <span>{question}</span>
                          <SendIcon className="h-3.5 w-3.5 shrink-0 text-neutral-400 transition-[translate,color] duration-150 ease-out [@media(hover:hover)]:group-hover:translate-x-0.5 [@media(hover:hover)]:group-hover:text-neutral-700 motion-reduce:transition-none" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((message) => {
                    if (message.role === "user") {
                      return (
                        <div key={message.id} className="flex justify-end">
                          <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-neutral-950 px-3.5 py-2.5 text-xs leading-5 text-white">
                            {message.text}
                          </div>
                        </div>
                      );
                    }

                    if (message.error) {
                      return (
                        <div
                          key={message.id}
                          role={message.cancelled ? "status" : "alert"}
                          className={cn(
                            "flex items-start justify-between gap-3 rounded-2xl rounded-bl-sm border px-3.5 py-2.5 text-xs leading-5",
                            message.cancelled
                              ? "border-neutral-200 bg-neutral-50 text-neutral-600"
                              : "border-red-200 bg-red-50 text-red-700",
                          )}
                        >
                          <span className="min-w-0 flex-1">{message.text}</span>
                          {message.retryQuestion ? (
                            <button
                              type="button"
                              disabled={loading}
                              onClick={() =>
                                void retryTurn(message.id, message.retryQuestion)
                              }
                              className={cn(
                                "inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border bg-white px-2.5 py-1 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                                message.cancelled
                                  ? "border-neutral-200 text-neutral-700 hover:border-[#a3a3a3] hover:text-neutral-950 focus-visible:outline-neutral-950"
                                  : "border-red-200 text-red-700 hover:border-red-300 hover:text-red-900 focus-visible:outline-red-700",
                              )}
                            >
                              <RetryIcon />
                              <span>Retry</span>
                            </button>
                          ) : null}
                        </div>
                      );
                    }

                    return (
                      <div key={message.id} className="space-y-2.5">
                        <div className="rounded-2xl rounded-bl-sm border border-neutral-200 bg-neutral-50 px-3.5 py-3 text-xs leading-5 text-neutral-800 whitespace-pre-line">
                          {message.text}
                        </div>

                        {message.evidence.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-500">
                              Evidence:
                            </span>
                            {message.evidence.map((item) => (
                              <Link
                                key={item.id}
                                href={item.path}
                                onClick={() => {
                                  setEntered(false);
                                  setOpen(false);
                                }}
                                className="inline-flex items-center rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 transition hover:border-[#a3a3a3] hover:text-neutral-950"
                              >
                                {item.label} ↗
                              </Link>
                            ))}
                          </div>
                        ) : null}

                        {message.followUps.length > 0 && !loading ? (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {message.followUps.map((followUp) => (
                              <button
                                key={followUp}
                                type="button"
                                onClick={() => selectPrompt(followUp)}
                                className="rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-left text-[11px] font-medium text-neutral-600 transition hover:border-[#a3a3a3] hover:text-neutral-950"
                              >
                                {followUp}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}

                  {loading ? (
                    <AssistantLoadingBubble onStop={stopGeneration} />
                  ) : null}
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="border-t border-neutral-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void askQuestion(input);
                    }
                  }}
                  maxLength={AI_LIMITS.maxPublicQuestionChars}
                  placeholder="Ask about projects, metrics, or stack..."
                  disabled={loading}
                  aria-label="Ask a question about Ravi Dubey's portfolio"
                  className="no-scrollbar min-h-10 max-h-25 min-w-0 flex-1 resize-none rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs leading-5 text-neutral-950 placeholder:text-neutral-400 transition-[border-color,background-color] focus:border-[#a3a3a3] focus:bg-white focus:outline-none disabled:opacity-60"
                />
                {loading ? (
                  <button
                    type="button"
                    onClick={stopGeneration}
                    aria-label="Stop generating response"
                    className="inline-flex h-10 w-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-neutral-300 bg-neutral-100 transition duration-150 ease-out [@media(hover:hover)]:hover:border-red-200 [@media(hover:hover)]:hover:bg-red-50 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 motion-reduce:transition-none motion-reduce:active:scale-100"
                  >
                    <StopIcon />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send question"
                    className="inline-flex h-10 w-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl bg-foreground text-background transition duration-150 ease-out [@media(hover:hover)]:hover:opacity-90 active:scale-95 active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100"
                  >
                    <SendIcon />
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  );
}