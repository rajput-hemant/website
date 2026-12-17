import * as React from "react";
import { cn } from "@/flavors/fiducial/lib/utils";

/**
 * Every page.tsx wraps its content in this. Only a real client navigation
 * (which sets the "fd-page-in"/"fd-page-out" pair) settles the next page
 * in; the first paint never animates.
 */
export function Page({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <React.ViewTransition enter="fd-page-in" exit="fd-page-out" default="none">
      <main id="main" tabIndex={-1} className={cn("outline-none", className)}>
        {children}
      </main>
    </React.ViewTransition>
  );
}
