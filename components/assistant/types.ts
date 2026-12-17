import type { ResolvedEvidence } from "@/lib/ai/context/portfolioFacts";

export type ChapterScope = {
  chapterId: string;
  chapterTitle: string;
  chapterEyebrow: string;
  suggestedQuestions: string[];
  pathname: string;
};

export type MessageItem =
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

export type DrawerPhase = "closed" | "opening" | "entered" | "closing";