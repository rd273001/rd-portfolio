import { GoogleGenAI, type Interactions } from "@google/genai";

import { AI_LIMITS, getGeminiApiKey } from "./config";
import { AiServiceError, normalizeAiError } from "./errors";
import {
  getConfiguredModel,
  getFreeTierModelChain,
  isAllowlistedFreeModel,
} from "./models";

let cachedClient: { apiKey: string; client: GoogleGenAI } | null = null;

function getClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();

  if (!apiKey) {
    throw new AiServiceError(
      "not_configured",
      "AI is not configured for this environment.",
      503,
      false,
    );
  }

  if (!cachedClient || cachedClient.apiKey !== apiKey) {
    cachedClient = {
      apiKey,
      client: new GoogleGenAI({ apiKey, apiVersion: "v1beta" }),
    };
  }

  return cachedClient.client;
}

function resolveFreeTierModel(): string {
  const model = getConfiguredModel();

  if (!isAllowlistedFreeModel(model)) {
    throw new AiServiceError(
      "validation_error",
      `Configured GEMINI_MODEL "${model}" is not in the approved free-tier allowlist.`,
      503,
      false,
    );
  }

  return model;
}

export type MultimodalPart =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType: string };

function toSdkContent(
  parts: MultimodalPart[],
): Array<Interactions.TextContent | Interactions.ImageContent> {
  return parts.map((part) =>
    part.type === "text"
      ? { type: "text", text: part.text }
      : { type: "image", data: part.data, mime_type: part.mimeType },
  );
}

function createAttemptSignal(
  timeoutMs: number,
  callerSignal?: AbortSignal,
): { signal: AbortSignal; didTimeout: () => boolean } {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return {
    signal: callerSignal
      ? AbortSignal.any([callerSignal, timeoutSignal])
      : timeoutSignal,
    didTimeout: () => timeoutSignal.aborted && !callerSignal?.aborted,
  };
}

const FALLBACK_ERROR_CODES = new Set<AiServiceError["code"]>([
  "provider_unavailable",
  "quota_exceeded",
  "timeout",
  "stream_interrupted",
]);

function extractInteractionText(interaction: Interactions.Interaction): string {
  if (typeof interaction.output_text === "string" && interaction.output_text) {
    return interaction.output_text;
  }

  const steps = interaction.steps ?? [];
  const chunks: string[] = [];

  for (const step of steps) {
    if (step.type === "model_output" && Array.isArray(step.content)) {
      for (const item of step.content) {
        if (item.type === "text" && typeof item.text === "string") {
          chunks.push(item.text);
        }
      }
    }
  }

  return chunks.join("");
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function parseJsonPayload<T>(raw: string): T {
  const cleaned = stripJsonFence(raw);
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new SyntaxError("Malformed JSON payload");
  }
}

export async function runStructuredInteraction<T>(options: {
  systemInstruction: string;
  parts: MultimodalPart[];
  schema: Record<string, unknown>;
  maxOutputTokens?: number;
  thinkingLevel?: Interactions.ThinkingLevel;
  signal?: AbortSignal;
}): Promise<{ data: T; model: string }> {
  const client = getClient();
  const primaryModel = resolveFreeTierModel();
  const modelChain = getFreeTierModelChain(primaryModel);

  let lastError: AiServiceError | null = null;

  for (let i = 0; i < modelChain.length; i += 1) {
    const model = modelChain[i];
    const hasNextModel = i < modelChain.length - 1;
    const attemptTimeoutMs = hasNextModel
      ? AI_LIMITS.primaryAttemptTimeoutMs
      : AI_LIMITS.requestTimeoutMs;
    const { signal: attemptSignal, didTimeout } = createAttemptSignal(
      attemptTimeoutMs,
      options.signal,
    );

    try {
      const response = await client.interactions.create(
        {
          model: model as Interactions.Model,
          system_instruction: options.systemInstruction,
          input: [{ type: "user_input", content: toSdkContent(options.parts) }],
          store: false,
          generation_config: {
            max_output_tokens:
              options.maxOutputTokens ?? AI_LIMITS.maxOutputTokensAdmin,
            ...(options.thinkingLevel && model.startsWith("gemini-")
              ? { thinking_level: options.thinkingLevel }
              : {}),
          },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: options.schema,
          },
        },
        {
          timeout_ms: attemptTimeoutMs,
          retries: { strategy: "none" },
          fetchOptions: { signal: attemptSignal },
        },
      );

      const text = stripJsonFence(extractInteractionText(response));
      if (!text) {
        console.error("[ai] empty interaction response", {
          model,
          status: response.status,
          usage: response.usage,
        });
        throw new AiServiceError(
          "stream_interrupted",
          "The model returned an empty response. Please try again.",
          502,
          true,
        );
      }

      try {
        const parsed = parseJsonPayload<T>(text);
        return { data: parsed, model };
      } catch {
        console.error("[ai] incomplete or malformed JSON response", {
          model,
          status: response.status,
          textLength: text.length,
          usage: response.usage,
        });
        throw new AiServiceError(
          "stream_interrupted",
          "The model response was incomplete or malformed JSON. Please retry.",
          502,
          true,
        );
      }
    } catch (error) {
      const normalized = didTimeout()
        ? new AiServiceError(
            "timeout",
            "The AI request timed out. Please try again.",
            504,
            true,
          )
        : normalizeAiError(error);
      lastError = normalized;

      if (
        hasNextModel &&
        FALLBACK_ERROR_CODES.has(normalized.code) &&
        !options.signal?.aborted
      ) {
        console.warn("[ai] falling back to next free-tier model", {
          from: model,
          to: modelChain[i + 1],
          reason: normalized.code,
        });
        continue;
      }

      throw normalized;
    }
  }

  throw (
    lastError ??
    new AiServiceError(
      "internal_error",
      "Unexpected termination while running AI request.",
      500,
      false,
    )
  );
}

export async function createStreamingInteraction(options: {
  systemInstruction: string;
  input: NonNullable<Interactions.Interaction["input"]>;
  maxOutputTokens?: number;
  thinkingLevel?: Interactions.ThinkingLevel;
  signal?: AbortSignal;
}) {
  const client = getClient();
  const model = resolveFreeTierModel();

  try {
    const stream = await client.interactions.create(
      {
        model: model as Interactions.Model,
        system_instruction: options.systemInstruction,
        input: options.input,
        store: false,
        stream: true,
        generation_config: {
          max_output_tokens:
            options.maxOutputTokens ?? AI_LIMITS.maxOutputTokensPublic,
        },
      },
      {
        timeout_ms: AI_LIMITS.requestTimeoutMs,
        retries: { strategy: "none" },
        ...(options.signal ? { fetchOptions: { signal: options.signal } } : {}),
      },
    );

    return { stream, model };
  } catch (error) {
    throw normalizeAiError(error);
  }
}