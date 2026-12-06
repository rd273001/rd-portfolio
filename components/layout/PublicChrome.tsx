"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { VisitorTracker } from "@/components/analytics/VisitorTracker";
import { PortfolioAssistant } from "@/components/assistant/PortfolioAssistant";

type PublicChromeProps = {
  header: ReactNode;
  children: ReactNode;
};

export function PublicChrome({ header, children }: PublicChromeProps) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return children;
  }

  return (
    <>
      {header}
      {children}
      <VisitorTracker />
      <PortfolioAssistant />
    </>
  );
}