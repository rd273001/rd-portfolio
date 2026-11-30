const FETCH_TIMEOUT_MS = 6_000;
const MAX_HTML_BYTES = 250_000;
const MAX_EXTRACTED_CHARS = 8_000;

function isSafePublicUrl(rawUrl: string): URL | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    return null;
  }

  return parsed;
}

function extractReadableText(html: string): string {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");

  const text = withoutScripts
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();

  return text.slice(0, MAX_EXTRACTED_CHARS);
}

export type JobUrlFetchResult =
  | { ok: true; text: string }
  | { ok: false; warning: string };

/**
 * Best-effort, SSRF-safe server fetch for an optional job listing URL.
 * Treats retrieved content as untrusted data and fails gracefully on
 * auth-walled or client-rendered portals so the user can paste text or screenshots.
 */
export async function fetchJobUrlText(
  rawUrl: string,
  signal?: AbortSignal,
): Promise<JobUrlFetchResult> {
  const safeUrl = isSafePublicUrl(rawUrl);
  if (!safeUrl) {
    return {
      ok: false,
      warning:
        "The job URL could not be validated (must be a public https:// URL). Continuing with your pasted JD / screenshots.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const onParentAbort = () => controller.abort();
  signal?.addEventListener("abort", onParentAbort, { once: true });

  try {
    const response = await fetch(safeUrl.toString(), {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent": "RaviPortfolioJobWorkbench/1.0",
        Accept: "text/html,application/xhtml+xml,text/plain",
      },
    });

    if (!response.ok) {
      return {
        ok: false,
        warning: `Could not retrieve the job URL (HTTP ${response.status}). Many portals require login or JS rendering—paste the JD text or upload screenshots instead.`,
      };
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/")) {
      return {
        ok: false,
        warning:
          "The job URL did not return readable HTML/text. Please paste the JD text or upload screenshots.",
      };
    }

    const raw = (await response.text()).slice(0, MAX_HTML_BYTES);
    const extracted = extractReadableText(raw);

    if (extracted.length < 180) {
      return {
        ok: false,
        warning:
          "Very little readable text was found at that URL (likely client-rendered). Please paste the JD text or upload screenshots.",
      };
    }

    return { ok: true, text: extracted };
  } catch {
    return {
      ok: false,
      warning:
        "The job URL could not be fetched. Continuing with your pasted JD / screenshots.",
    };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onParentAbort);
  }
}