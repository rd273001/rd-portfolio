import type { ReactNode } from "react";

/** Opens external URLs and standalone asset paths in a new browser tab. */
function opensInNewTab(href: string) {
  return (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("/")
  );
}

/** Anchor link for resume/social header actions with safe new-tab accessibility labels. */
export function ActionLink({
  href,
  className,
  children,
  onClick,
}: {
  href: string;
  className: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const external = opensInNewTab(href);

  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  );
}
