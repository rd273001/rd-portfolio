import type { NavigationItem } from "@/content/types";

export type HeaderAction = {
  id: string;
  label: string;
  href: string;
};

export type SiteHeaderProps = {
  brand: string;
  navigation: NavigationItem[];
  resume?: HeaderAction | null;
  utilities: HeaderAction[];
};

export const headerFocusRing =
  "focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background";
