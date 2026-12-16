import * as React from "react";
import { cn } from "@/flavors/broadside/lib/utils";

/**
 * A section title over a heavy rule: the section's number in small print, the
 * title widening as it scrolls into view, and facts or a link on the right.
 */
export function SectionHead({
  id,
  n,
  title,
  aside,
  action,
  size = "h2",
  className,
}: {
  id: string;
  n?: string;
  title: React.ReactNode;
  /** Small print on the right. */
  aside?: React.ReactNode;
  /** A link or control on the right, set in text type. */
  action?: React.ReactNode;
  size?: "title" | "h2" | "h3";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid items-end gap-x-6 gap-y-4 border-b-2 border-ink pb-4 sm:grid-cols-[minmax(0,1fr)_auto]",
        className
      )}
    >
      <div className="min-w-0">
        {n ? <p className="mb-3 meta">{n}</p> : null}
        <h2
          id={id}
          className={cn(
            "scroll-wide origin-left",
            size === "title"
              ? "text-title"
              : size === "h2"
                ? "text-h2"
                : "text-h3"
          )}
        >
          {title}
        </h2>
      </div>
      {aside || action ? (
        <div className="grid gap-1.5 sm:justify-items-end sm:text-right">
          {aside ? <div className="grid gap-1.5 meta">{aside}</div> : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
