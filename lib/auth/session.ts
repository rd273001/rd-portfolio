import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { isAllowlisted } from "@/lib/auth/allowlist";
import { safeAdminCallbackUrl } from "@/lib/auth/redirect";

export async function getAdminSession() {
  const session = await auth();
  const email = session?.user?.email;

  if (!isAllowlisted(email)) {
    return null;
  }

  return session;
}

export async function requireAdmin(callbackPath?: string) {
  const session = await getAdminSession();

  if (!session?.user?.email) {
    if (callbackPath) {
      const target = safeAdminCallbackUrl(callbackPath);
      redirect(`/admin/login?callbackUrl=${encodeURIComponent(target)}`);
    }
    redirect("/admin/login");
  }

  return session;
}