import type * as React from "react";

/**
 * A side of the front page, headed as a record label is: the side's letter
 * in a small label disc, the title, and an action on the run-out.
 */
export function SideBand({
  id,
  side,
  title,
  action,
}: {
  id: string;
  side: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="side-band">
      <span aria-hidden className="side-band-disc">
        <span>{side}</span>
      </span>
      <h2 id={id} className="text-h2">
        {title}
      </h2>
      {action ? <div className="side-band-action">{action}</div> : null}
    </div>
  );
}
