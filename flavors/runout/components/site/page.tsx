import * as React from "react";
import { cn } from "@/flavors/runout/lib/utils";

/**
 * Every page.tsx wraps its content in this. Only a real client navigation
 * (which sets the page-in and page-out pair) dissolves to the next page;
 * the first paint never animates.
 */
export function Page({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <React.ViewTransition enter="ro-page-in" exit="ro-page-out" default="none">
      <main id="main" tabIndex={-1} className={cn("outline-none", className)}>
        {children}
      </main>
    </React.ViewTransition>
  );
}
