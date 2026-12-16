import * as React from "react";
import { cn } from "@/flavors/almanac/lib/utils";

/** A section title under the thick and thin rule, its running head in small caps. */
export function SectionHead({
  id,
  kicker,
  title,
  aside,
  action,
  size = "h2",
  className,
}: {
  id: string;
  kicker?: React.ReactNode;
  title: React.ReactNode;
  /** Small caps on the right. */
  aside?: React.ReactNode;
  /** A link or control on the right. */
  action?: React.ReactNode;
  size?: "title" | "h2" | "h3";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rule-double grid items-end gap-x-6 gap-y-3 pb-5 sm:grid-cols-[minmax(0,1fr)_auto]",
        className
      )}
    >
      <div className="min-w-0">
        {kicker ? <p className="mb-3 caps">{kicker}</p> : null}
        <h2
          id={id}
          className={cn(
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
        <div className="grid gap-1 sm:justify-items-end sm:text-right">
          {aside ? <div className="caps">{aside}</div> : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
