import { runStructuredInteraction } from "@/lib/ai/client";
import { AI_LIMITS, isAiConfigured } from "@/lib/ai/config";
import { resolveEvidenceLinks } from "@/lib/ai/context/portfolioFacts";
import { AiServiceError, normalizeAiError } from "@/lib/ai/errors";
import {
  buildPublicAssistantSystemInstruction,
  buildPublicAssistantUserPrompt,
  type AssistantHistoryTurn,
} from "@/lib/ai/prompts/assistantPrompts";
import { checkPublicAssistantRateLimit } from "@/lib/ai/rateLimit";
import {
  PUBLIC_ASSISTANT_JSON_SCHEMA,
  type PublicAssistantResponse,
} from "@/lib/ai/schemas/assistant";
import { getRequestIp } from "@/lib/contact/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

function parseHistory(raw: unknown): AssistantHistoryTurn[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const turns: AssistantHistoryTurn[] = [];

  for (const item of raw.slice(-AI_LIMITS.maxPublicHistoryTurns)) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const obj = item as Record<string, unknown>;
    const role = obj.role;
    const text = typeof obj.text === "string" ? obj.text.trim() : "";

    if ((role === "user" || role === "assistant") && text.length > 0) {
      turns.push({
        role,
        text: text.slice(0, 600),
      });
    }
  }

  return turns;
}

export async function GET() {
  return json({ configured: isAiConfigured() });
}

export async function POST(request: Request) {
  const ip = getRequestIp(request);
  const rateLimit = await checkPublicAssistantRateLimit(ip);

  if (!rateLimit.allowed) {
    return json(
      {
        error:
          rateLimit.reason === "daily_cap"
            ? "The assistant reached today's shared free-tier request cap. Please try again tomorrow."
            : "Too many questions in a short window. Please wait a few minutes before asking again.",
        code: "rate_limited",
      },
      429,
    );
  }

  if (!isAiConfigured()) {
    return json(
      {
        error: "Portfolio assistant is not configured for this environment.",
        code: "not_configured",
      },
      503,
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json(
        { error: "Request body must be a JSON object.", code: "validation_error" },
        400,
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return json(
      { error: "Invalid JSON request body.", code: "validation_error" },
      400,
    );
  }

  const rawQuestion = typeof body.question === "string" ? body.question.trim() : "";
  if (!rawQuestion) {
    return json(
      { error: "Please enter a question.", code: "validation_error" },
      400,
    );
  }
  if (rawQuestion.length > AI_LIMITS.maxPublicQuestionChars) {
    return json(
      {
        error: `Question must be ${AI_LIMITS.maxPublicQuestionChars} characters or fewer.`,
        code: "validation_error",
      },
      400,
    );
  }

  const rawPathname = typeof body.pathname === "string" ? body.pathname.trim() : "/";
  const pathname =
    rawPathname.startsWith("/") && rawPathname.length <= 120 ? rawPathname : "/";
  const rawChapterId =
    typeof body.chapterId === "string" ? body.chapterId.trim() : "";
  const chapterId =
    rawChapterId.length > 0 && rawChapterId.length <= 80 ? rawChapterId : undefined;
  const history = parseHistory(body.history);

  try {
    const { data, model } = await runStructuredInteraction<PublicAssistantResponse>({
      systemInstruction: buildPublicAssistantSystemInstruction(pathname, chapterId),
      parts: [
        {
          type: "text",
          text: buildPublicAssistantUserPrompt(rawQuestion, history),
        },
      ],
      schema: PUBLIC_ASSISTANT_JSON_SCHEMA,
      maxOutputTokens: AI_LIMITS.maxOutputTokensPublic,
      thinkingLevel: "low",
      signal: request.signal,
    });

    const answer = typeof data.answer === "string" ? data.answer.trim() : "";
    if (!answer) {
      throw new AiServiceError(
        "provider_unavailable",
        "Assistant returned an empty response. Please try again.",
        502,
        true,
      );
    }

    const citedFactIds = Array.isArray(data.citedFactIds)
      ? data.citedFactIds.filter((id): id is string => typeof id === "string")
      : [];
    const evidence = resolveEvidenceLinks(citedFactIds);

    const followUps = Array.isArray(data.followUps)
      ? data.followUps
          .filter((q): q is string => typeof q === "string" && q.trim().length > 0)
          .slice(0, 3)
      : [];

    return json({
      answer,
      evidence,
      followUps,
      outOfScope: Boolean(data.outOfScope),
      model,
    });
  } catch (error) {
    const normalized =
      error instanceof AiServiceError ? error : normalizeAiError(error);
    return json(
      {
        error: normalized.message,
        code: normalized.code,
      },
      normalized.status,
    );
  }
}
