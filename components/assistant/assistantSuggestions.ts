export type AssistantSuggestionSet = {
  contextLabel: string;
  questions: string[];
};

export function getAssistantSuggestions(
  pathname: string,
): AssistantSuggestionSet {
  if (pathname.startsWith("/work/dfc-app")) {
    return {
      contextLabel: "DFC Case Study",
      questions: [
        "How did you isolate the 161 MB Zoom SDK?",
        "What changed in DFC app start & crash rate?",
        "How does the Crashlytics contextual logger work?",
      ],
    };
  }

  if (pathname.startsWith("/work/aptibooster")) {
    return {
      contextLabel: "AptiBooster Case Study",
      questions: [
        "How did MMKV persistence work with TanStack Query?",
        "What did the Flashlight Home CPU lab measure?",
        "What was Ravi's scope on AptiBooster?",
      ],
    };
  }

  if (pathname.startsWith("/work/certificate-generator")) {
    return {
      contextLabel: "Certificate Generator",
      questions: [
        "How does the pdf-lib & Drive pipeline work?",
        "What volume of certificates did it process?",
      ],
    };
  }

  if (pathname.startsWith("/work")) {
    return {
      contextLabel: "Work Archive",
      questions: [
        "Which projects are production vs personal?",
        "Summarize Ravi's mobile engineering impact",
        "What did Ravi contribute on Inkyst?",
      ],
    };
  }

  return {
    contextLabel: "Portfolio Overview",
    questions: [
      "Summarize Ravi's production mobile impact",
      "How did he reduce DFC's install size by 161.1 MB?",
      "What web & Next.js architecture has he built?",
    ],
  };
}
