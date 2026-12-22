import * as React from "react";
import { cn } from "@/flavors/darkroom/lib/utils";

/**
 * A section heading as the darkroom writes one: a strip of tape across the
 * bench with its step on the left, the name in pen, and a note and a way on
 * at the right. It replaces the shared SectionHead on the home page.
 */
export function StripHead({
  id,
  step,
  title,
  note,
  action,
  className,
}: {
  id: string;
  /** What this step is in the darkroom, `Bath 1` or `In the gate`. */
  step: string;
  title: React.ReactNode;
  note?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid items-end gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto]",
        className
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2">
        <p className="tape edge text-ink">{step}</p>
        <h2 id={id} className="text-h2">
          {title}
        </h2>
        {note ? <p className="edge">{note}</p> : null}
      </div>
      {action}
    </div>
  );
}
