import * as React from "react";
import { linkClass } from "@/flavors/broadside/components/ui/link-class";
import { cn } from "@/flavors/broadside/lib/utils";

import { safeHref } from "@/lib/safe-href";

/** A link off the site: new tab, no referrer, said aloud. */
export function ExternalLink({
  href,
  arrow = true,
  className,
  children,
}: {
  href: string;
  arrow?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={safeHref(href)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(linkClass, className)}
    >
      {children}
      {arrow ? <span aria-hidden> ↗</span> : null}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
