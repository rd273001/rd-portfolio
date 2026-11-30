import { runStructuredInteraction, type MultimodalPart } from "@/lib/ai/client";
import { isAiConfigured } from "@/lib/ai/config";
import { buildPrivateCareerContext } from "@/lib/ai/context/privateCareerContext";
import {
  resolveEvidenceLinks,
  type ResolvedEvidence,
} from "@/lib/ai/context/portfolioFacts";
import { AiServiceError, normalizeAiError } from "@/lib/ai/errors";
import { fetchJobUrlText } from "@/lib/ai/jobUrlFetch";
import {
  buildWorkbenchPrompt,
  TASK_JSON_SCHEMAS,
} from "@/lib/ai/prompts/workbenchPrompts";
import { parseWorkbenchRequest } from "@/lib/ai/schemas/workbench";
import { getAdminSession } from "@/lib/auth/session";

export const runtime = "nodejs";

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

function collectFactIdsFromValue(value: unknown, target: Set<string>) {
  if (!value || typeof value !== "object") {
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectFactIdsFromValue(item, target);
    }
    return;
  }
  const obj = value as Record<string, unknown>;
  if (Array.isArray(obj.factIds)) {
    for (const id of obj.factIds) {
      if (typeof id === "string") {
        target.add(id);
      }
    }
  }
  for (const child of Object.values(obj)) {
    if (child && typeof child === "object") {
      collectFactIdsFromValue(child, target);
    }
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session?.user?.email) {
    return json(
      { error: "Admin authentication is required.", code: "unauthorized" },
      401,
    );
  }

  if (!isAiConfigured()) {
    return json(
      {
        error: "AI is not configured for this environment.",
        code: "not_configured",
      },
      503,
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON payload.", code: "validation_error" }, 400);
  }

  const parsed = parseWorkbenchRequest(payload);
  if (!parsed.ok) {
    return json({ error: parsed.error, code: "validation_error" }, 400);
  }

  const req = parsed.data;
  const warnings: string[] = [];
  let fetchedUrlText: string | undefined;

  if (req.jobUrl && !req.jdText) {
    const fetched = await fetchJobUrlText(req.jobUrl, request.signal);
    if (fetched.ok) {
      fetchedUrlText = fetched.text;
    } else {
      warnings.push(fetched.warning);
      if (req.images.length === 0 && !req.applicationQuestions) {
        return json(
          {
            error: fetched.warning,
            code: "validation_error",
          },
          400,
        );
      }
    }
  } else if (req.jobUrl) {
    const fetched = await fetchJobUrlText(req.jobUrl, request.signal);
    if (fetched.ok) {
      fetchedUrlText = fetched.text;
    } else {
      warnings.push(fetched.warning);
    }
  }

  const careerContext = buildPrivateCareerContext({
    masterVariant: req.masterVariant,
    customResumeText: req.customResumeText,
    personalProfile: req.personalProfile,
  });

  const { systemInstruction, userPrompt } = buildWorkbenchPrompt(
    careerContext,
    req,
    fetchedUrlText,
  );

  const parts: MultimodalPart[] = [
    { type: "text", text: userPrompt },
    ...req.images.map(
      (img): MultimodalPart => ({
        type: "image",
        data: img.data,
        mimeType: img.mimeType,
      }),
    ),
  ];

  try {
    const result = await runStructuredInteraction<Record<string, unknown>>({
      systemInstruction,
      parts,
      schema: TASK_JSON_SCHEMAS[req.task],
      signal: request.signal,
    });

    const citedIds = new Set<string>();
    collectFactIdsFromValue(result.data, citedIds);
    const evidence: ResolvedEvidence[] = resolveEvidenceLinks([...citedIds]);

    return json({
      ok: true,
      task: req.task,
      model: result.model,
      warnings,
      evidence,
      result: result.data,
    });
  } catch (error) {
    const normalized =
      error instanceof AiServiceError ? error : normalizeAiError(error);
    return json(
      {
        error: normalized.message,
        code: normalized.code,
        retryable: normalized.retryable,
      },
      normalized.status,
    );
  }
}