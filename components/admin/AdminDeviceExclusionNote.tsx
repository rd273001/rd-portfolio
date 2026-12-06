"use client";

import { useEffect } from "react";

import { ANALYTICS_IGNORE_STORAGE_KEY } from "@/lib/analytics/constants";

export function AdminDeviceExclusionNote() {
  useEffect(() => {
    try {
      window.localStorage.setItem(ANALYTICS_IGNORE_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures in restricted browsing modes.
    }
  }, []);

  return (
    <div className="mt-6 rounded-2xl border border-border bg-surface px-4 py-3 text-xs leading-5 text-muted">
      <span className="font-medium text-foreground">
        This browser is excluded from visitor counts
      </span>{" "}
      (1-year owner cookie + local flag active, refreshed on every admin visit).
      When testing <span className="font-mono text-foreground">ravidubey.in</span>{" "}
      in Incognito, append{" "}
      <span className="font-mono text-foreground">?no_track=1</span> once per
      tab session.
    </div>
  );
}
