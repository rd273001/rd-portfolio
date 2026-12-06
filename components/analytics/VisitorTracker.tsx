"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import {
  ANALYTICS_IGNORE_STORAGE_KEY,
  ANALYTICS_NO_TRACK_SESSION_KEY,
} from "@/lib/analytics/constants";

const PRODUCTION_HOSTNAMES = new Set(["ravidubey.in", "www.ravidubey.in"]);

export function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api")) {
      return;
    }

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("no_track") === "1") {
        window.sessionStorage.setItem(ANALYTICS_NO_TRACK_SESSION_KEY, "1");
        return;
      }

      if (navigator.webdriver) {
        return;
      }

      if (!PRODUCTION_HOSTNAMES.has(window.location.hostname.toLowerCase())) {
        return;
      }

      if (
        window.localStorage.getItem(ANALYTICS_IGNORE_STORAGE_KEY) === "1" ||
        window.sessionStorage.getItem(ANALYTICS_NO_TRACK_SESSION_KEY) === "1"
      ) {
        return;
      }

      const viewedKey = `rd_viewed:${pathname}`;
      if (window.sessionStorage.getItem(viewedKey) === "1") {
        return;
      }
      window.sessionStorage.setItem(viewedKey, "1");

      void fetch("/api/analytics/visit", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pathname,
          referrer: document.referrer || "",
        }),
      }).catch(() => {});
    } catch {
      // Ignore storage or network errors on restricted browsers.
    }
  }, [pathname]);

  return null;
}
