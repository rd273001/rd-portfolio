import { AI_LIMITS } from "@/lib/ai/config";
import { consumeRateLimit } from "@/lib/contact/rate-limit";
import { getSupabaseAdmin } from "@/lib/feedback/client";

type RateLimitCheckResult =
  | { allowed: true }
  | { allowed: false; reason: "ip_window" | "daily_cap" };

type RpcLimitRow = {
  allowed: boolean;
  remaining: number;
  reset_at: string;
};

async function consumeSupabaseLimit(
  key: string,
  max: number,
  windowMs: number,
): Promise<boolean | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return null;
  }

  try {
    const { data, error } = await supabase.rpc("consume_assistant_rate_limit", {
      p_key: key,
      p_max: max,
      p_window_ms: windowMs,
    });

    if (error) {
      console.warn("[ai] rate limit rpc error; falling back to memory:", error.message);
      return null;
    }

    const row = Array.isArray(data)
      ? (data[0] as RpcLimitRow | undefined)
      : (data as RpcLimitRow | null);

    if (!row || typeof row.allowed !== "boolean") {
      return null;
    }

    return row.allowed;
  } catch (err) {
    console.warn(
      "[ai] rate limit rpc exception; falling back to memory:",
      err instanceof Error ? err.message : String(err),
    );
    return null;
  }
}

/**
 * Enforces per-IP burst limits and a global daily cap across serverless
 * instances using Supabase when configured, falling back cleanly to the
 * in-memory limiter if Supabase is unavailable or unmigrated.
 */
export async function checkPublicAssistantRateLimit(
  ip: string,
): Promise<RateLimitCheckResult> {
  const now = Date.now();
  const ipKey = `public-assistant:ip:${ip}`;
  const utcDay = new Date(now).toISOString().slice(0, 10);
  const dailyKey = `public-assistant:daily:${utcDay}`;

  const ipAllowedRemote = await consumeSupabaseLimit(
    ipKey,
    AI_LIMITS.publicRateLimitMax,
    AI_LIMITS.publicRateLimitWindowMs,
  );

  const ipAllowed =
    ipAllowedRemote !== null
      ? ipAllowedRemote
      : consumeRateLimit(ipKey, now, {
          max: AI_LIMITS.publicRateLimitMax,
          windowMs: AI_LIMITS.publicRateLimitWindowMs,
        });

  if (!ipAllowed) {
    return { allowed: false, reason: "ip_window" };
  }

  const dailyAllowedRemote = await consumeSupabaseLimit(
    dailyKey,
    AI_LIMITS.publicDailyCap,
    AI_LIMITS.publicDailyWindowMs,
  );

  const dailyAllowed =
    dailyAllowedRemote !== null
      ? dailyAllowedRemote
      : consumeRateLimit(dailyKey, now, {
          max: AI_LIMITS.publicDailyCap,
          windowMs: AI_LIMITS.publicDailyWindowMs,
        });

  if (!dailyAllowed) {
    return { allowed: false, reason: "daily_cap" };
  }

  return { allowed: true };
}
