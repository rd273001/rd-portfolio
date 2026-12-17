import { AI_LIMITS } from "@/lib/ai/config";

import type { ChapterScope, MessageItem } from "./types";

/** Filter out failed/errored turns before sending conversation context to `/api/assistant`. */
export function buildCompletedHistory(
  items: MessageItem[],
  maxTurns: number = AI_LIMITS.maxPublicHistoryTurns,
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

  return completed.slice(-maxTurns);
}

/** Only keep a focused chapter scope while the user remains on the route that set it. */
export function getActiveChapterScope(
  chapterScope: ChapterScope | null,
  pathname: string,
): ChapterScope | null {
  return chapterScope && chapterScope.pathname === pathname
    ? chapterScope
    : null;
}