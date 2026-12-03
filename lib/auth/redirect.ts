export const DEFAULT_ADMIN_PATH = "/admin/feedback";

/**
 * Ensures post-login redirects stay strictly inside `/admin/*` (excluding `/admin/login`)
 * so unauthenticated visits to `/admin/job-prep` return there after Google sign-in
 * without introducing an open-redirect vector.
 */
export function safeAdminCallbackUrl(raw?: string | null): string {
  if (!raw) {
    return DEFAULT_ADMIN_PATH;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return DEFAULT_ADMIN_PATH;
  }

  try {
    const parsed = trimmed.startsWith("/")
      ? new URL(trimmed, "https://ravidubey.in")
      : new URL(trimmed);

    const path = `${parsed.pathname}${parsed.search}`;
    if (path.startsWith("/admin") && !path.startsWith("/admin/login")) {
      return path;
    }
  } catch {
    // Fall back to default admin path on malformed URLs.
  }

  return DEFAULT_ADMIN_PATH;
}
