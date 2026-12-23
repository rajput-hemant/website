"use client";

import * as React from "react";
import { cn } from "@/flavors/fiducial/lib/utils";

/**
 * The logbook on the desk, opened at its first spread: the cover turned
 * back on its spine shows the bookplate inside it (the page's title, the
 * keeper and the lede), the first leaf the index. The cover is a real
 * leaf in 3D: close it and it swings over the index to show its front;
 * open it and it swings back. It rests open, so the page reads the same
 * without script and with motion off (the swing is then instant). The
 * cover comes first in the document, so on a phone, to a screen reader
 * and on paper the title leads and the contents follow; wide, the grid
 * sets the index beside it as the right-hand leaf.
 */
export function LogbookCover({
  inside,
  front,
  index,
  className,
}: {
  /** The inside of the cover: the bookplate with the title. */
  inside: React.ReactNode;
  /** The front of the cover: its label, decoration only. */
  front: React.ReactNode;
  /** The first leaf, under the cover. */
  index: React.ReactNode;
  className?: string;
}) {
  const [closed, setClosed] = React.useState(false);
  return (
    <div
      className={cn("fd-book", className)}
      data-closed={closed ? "" : undefined}
    >
      <div className="fd-book-spread">
        <div className="fd-book-cover">
          <div className="fd-book-inside">{inside}</div>
          <div aria-hidden className="fd-book-front">
            {front}
          </div>
        </div>
        <div className="fd-book-leaf" inert={closed}>
          {index}
        </div>
      </div>
      <button
        type="button"
        aria-pressed={closed}
        onClick={() => setClosed((c) => !c)}
        data-voice="pluck"
        className="fd-book-toggle"
      >
        {closed ? "Open the logbook" : "Close the logbook"}
      </button>
    </div>
  );
}
