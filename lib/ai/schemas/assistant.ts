export type PublicAssistantResponse = {
  answer: string;
  citedFactIds: string[];
  followUps: string[];
  outOfScope: boolean;
};

export const PUBLIC_ASSISTANT_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: ["answer", "citedFactIds", "followUps", "outOfScope"],
  properties: {
    answer: {
      type: "string",
      description:
        "Clear, concise, factual answer grounded strictly in VERIFIED PUBLIC PORTFOLIO FACTS. Use short paragraphs or bullet lines separated by newlines. Never invent metrics, dates, skills, or URLs.",
    },
    citedFactIds: {
      type: "array",
      description:
        "Up to 5 exact fact IDs from VERIFIED PUBLIC PORTFOLIO FACTS (e.g. 'metric:dfc-zoom-delivery', 'project:aptibooster', 'experience:dfc-software-engineer') that directly support the answer.",
      items: { type: "string" },
    },
    followUps: {
      type: "array",
      description:
        "2 or 3 short, natural follow-up questions a recruiter or engineer might ask next about Ravi's verified work.",
      items: { type: "string" },
    },
    outOfScope: {
      type: "boolean",
      description:
        "True if the question asks for private personal info (CTC, notice period, phone), unverified claims, or unrelated off-topic tasks.",
    },
  },
};
