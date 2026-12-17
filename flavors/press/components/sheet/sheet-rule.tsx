import * as React from "react";
import { cn } from "@/flavors/press/lib/utils";

/**
 * A part of an inner sheet: its title on a rule across the measure with a
 * slug note set flush right, the way a make-up sheet names its parts.
 */
export function SheetRule({
  id,
  title,
  note,
  action,
  className,
}: {
  id: string;
  title: React.ReactNode;
  note?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-ink pb-2",
        className
      )}
    >
      <h2 id={id} className="text-h2">
        {title}
      </h2>
      {note ? <p className="slug">{note}</p> : null}
      {action}
    </div>
  );
}
