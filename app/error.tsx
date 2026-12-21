"use client";

import { PageShell } from "@/components/sections";
import { RouteError } from "@/components/sections/RouteError";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageShell>
      <RouteError reset={reset} />
    </PageShell>
  );
}