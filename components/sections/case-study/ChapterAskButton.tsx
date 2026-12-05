"use client";

export const ASSISTANT_OPEN_EVENT = "portfolio-assistant:open";

export type AssistantOpenDetail = {
  chapterId?: string;
  chapterTitle?: string;
  chapterEyebrow?: string;
  suggestedQuestions?: string[];
};

type ChapterAskButtonProps = {
  chapterId: string;
  chapterTitle: string;
  chapterEyebrow: string;
  suggestedQuestions: string[];
};

export function ChapterAskButton({
  chapterId,
  chapterTitle,
  chapterEyebrow,
  suggestedQuestions,
}: ChapterAskButtonProps) {
  function handleClick() {
    window.dispatchEvent(
      new CustomEvent<AssistantOpenDetail>(ASSISTANT_OPEN_EVENT, {
        detail: {
          chapterId,
          chapterTitle,
          chapterEyebrow,
          suggestedQuestions,
        },
      }),
    );
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex h-8 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-full border border-border bg-background px-3 text-xs leading-4 font-medium text-muted will-change-[scale] transition-[scale,background-color,border-color,color] duration-200 ease-out [@media(hover:hover)]:hover:border-foreground/30 [@media(hover:hover)]:hover:text-foreground active:scale-95 active:border-foreground/30 active:bg-surface active:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className="h-3.5 w-3.5 shrink-0"
        >
          <path
            d="M10 3.2L11.8 8.2L16.8 10L11.8 11.8L10 16.8L8.2 11.8L3.2 10L8.2 8.2L10 3.2Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
        <span>Ask about this chapter</span>
      </button>
    </div>
  );
}
