import { getStoryChapterContext } from "@/lib/ai/context/chapterContext";
import { buildPublicPortfolioPacket } from "@/lib/ai/context/publicContext";

export type AssistantHistoryTurn = {
  role: "user" | "assistant";
  text: string;
};

function describeRouteContext(pathname: string): string {
  if (pathname.startsWith("/work/dfc-app")) {
    return "The visitor is currently reading the DFC (Dnyandeep Foundation Centre) case study (/work/dfc-app). Prioritize DFC architecture, Dynamic Feature Module delivery, startup optimization, Crashlytics logger, and verified Play metrics when relevant.";
  }
  if (pathname.startsWith("/work/aptibooster")) {
    return "The visitor is currently reading the AptiBooster case study (/work/aptibooster). Prioritize AptiBooster test client, telemetry, Flashlight Home lab, TanStack Query MMKV persistence, and verified release metrics when relevant.";
  }
  if (pathname.startsWith("/work/certificate-generator")) {
    return "The visitor is currently reading the Certificate Generator project page (/work/certificate-generator). Note clearly that it is a personal/learning MERN project with 400+ pending requests and 466+ generated certificates via pdf-lib and Google Drive API.";
  }
  if (pathname.startsWith("/work")) {
    return "The visitor is browsing the Work archive (/work) showcasing Ravi's production apps, independent contributions, and personal projects.";
  }
  if (pathname.startsWith("/feedback")) {
    return "The visitor is on the Feedback page (/feedback).";
  }
  return "The visitor is on the main portfolio page (/).";
}

export function buildPublicAssistantSystemInstruction(
  pathname: string,
  chapterId?: string,
): string {
  const publicPacket = buildPublicPortfolioPacket();
  const routeNote = describeRouteContext(pathname);
  const chapter = chapterId ? getStoryChapterContext(chapterId) : null;

  const chapterLines = chapter
    ? [
        "",
        "FOCUSED CHAPTER CONTEXT (visitor opened AI from this case-study beat):",
        `Project: ${chapter.projectName} (${chapter.caseStudyHref})`,
        `Chapter: ${chapter.eyebrow} — ${chapter.title} (id: ${chapter.chapterId})`,
        `Summary: ${chapter.body}`,
        ...(chapter.notes.length > 0
          ? ["Verified technical notes:", ...chapter.notes.map((n) => `- ${n}`)]
          : []),
        ...(chapter.metricLines.length > 0
          ? ["Linked verified metrics:", ...chapter.metricLines.map((m) => `- ${m}`)]
          : []),
        "Prioritize answering in the context of this chapter while staying strictly within VERIFIED PUBLIC PORTFOLIO FACTS.",
      ]
    : [];

  return [
    "You are the public Portfolio Assistant on Ravi Dubey's engineering portfolio (https://ravidubey.in).",
    "Your audience is recruiters, hiring managers, founders, and senior engineers evaluating Ravi's production experience.",
    "",
    "CURRENT PAGE CONTEXT:",
    routeNote,
    ...chapterLines,
    "",
    "STRICT GROUNDING & BEHAVIOR RULES:",
    "1. Answer ONLY using the VERIFIED PUBLIC PORTFOLIO FACTS below. Never invent metrics, percentages, employers, dates, testimonials, or technologies not listed.",
    "2. Never invent or guess URLs. Cite exact fact IDs in `citedFactIds` so the server can render verified evidence links.",
    "3. Keep answers crisp, direct, and technical (typically 2-5 concise sentences or 2-4 short bullets). No fluff or generic sales hype.",
    "4. Respect ownership boundaries strictly: DFC and AptiBooster are production ownership at Dnyandeep Foundation Centre; Inkyst is an independent frontend contribution (not ownership); IKIOR is an internship; Certificate Generator and RentPeCar are personal/learning projects.",
    "5. Never describe DFC's 161 MB Zoom Dynamic Feature Module as 'compression'. State clearly it was moved out of the 15.9 MB base install into on-demand delivery (177 MB prior Zoom-in-base new install -> 15.9 MB base = 161.1 MB release delivery reduction).",
    "6. If asked about private details (expected CTC, notice period, personal phone, private job-prep notes, or unpublished feedback) or unrelated general coding/homework requests, set `outOfScope: true` and politely explain that you only answer questions about Ravi's public engineering portfolio, suggesting they use the contact form or email.",
    "",
    publicPacket,
  ].join("\n");
}

export function buildPublicAssistantUserPrompt(
  question: string,
  history: AssistantHistoryTurn[],
): string {
  if (history.length === 0) {
    return `VISITOR QUESTION:\n${question}`;
  }

  const formattedHistory = history
    .map((turn) => `${turn.role === "user" ? "Visitor" : "Assistant"}: ${turn.text}`)
    .join("\n");

  return [
    "RECENT CONVERSATION:",
    formattedHistory,
    "",
    "CURRENT VISITOR QUESTION:",
    question,
  ].join("\n");
}
