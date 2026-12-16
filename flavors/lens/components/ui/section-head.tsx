import * as React from "react";
import { cn } from "@/flavors/lens/lib/utils";

const sizes = {
  title: "text-title",
  h2: "text-h2",
  h3: "text-h3",
};

/** A section title: the micro kicker, the title, a note on the right, over a hairline. */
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
  /** Micro type on the right. */
  aside?: React.ReactNode;
  /** A link or control on the right. */
  action?: React.ReactNode;
  size?: "title" | "h2" | "h3";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid items-end gap-x-6 gap-y-4 border-b border-line pb-5 sm:grid-cols-[minmax(0,1fr)_auto]",
        className
      )}
    >
      <div className="min-w-0">
        {kicker ? <p className="mb-5 micro">{kicker}</p> : null}
        <h2 id={id} className={sizes[size]}>
          {title}
        </h2>
      </div>
      {aside || action ? (
        <div className="grid gap-1.5 sm:max-w-[24ch] sm:justify-items-end sm:text-right">
          {aside ? <div className="grid gap-1.5 micro">{aside}</div> : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
