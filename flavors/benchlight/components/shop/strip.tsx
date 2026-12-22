import * as React from "react";
import { cn } from "@/flavors/benchlight/lib/utils";

/**
 * A section's head on the shop front, stencilled the way a shop marks its
 * drawers: a number in a ring, the name, and a note and a link to the right
 * on a thin rail.
 */
export function Strip({
  id,
  no,
  title,
  note,
  action,
  className,
}: {
  id: string;
  no: string;
  title: React.ReactNode;
  note?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("bn-strip", className)}>
      <span aria-hidden className="bn-strip-no">
        {no}
      </span>
      <h2 id={id} className="bn-strip-title">
        {title}
      </h2>
      {note || action ? (
        <div className="bn-strip-side">
          {note ? <span className="label">{note}</span> : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
