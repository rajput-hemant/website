import type * as React from "react";

/**
 * Correspondence opens on the slip itself: a query slip torn off the pad
 * and pinned to the board, its number and the page's part typed along the
 * perforated edge, the title written on it, the figures on a tag beside.
 */
export function AskHead({
  title,
  lede,
  part,
  number,
  aside,
}: {
  title: React.ReactNode;
  lede?: React.ReactNode;
  /** Typed on the slip's edge: the page's part. */
  part: string;
  /** The slip's number, as the pad prints it. */
  number: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className="fd-askhead">
      <div className="fd-askhead-inner">
        <div className="fd-askhead-slip">
          <span aria-hidden className="fd-askhead-pin" />
          <p aria-hidden className="fd-askhead-edge">
            <span>{part}</span>
            <span>{number}</span>
          </p>
          <h1 className="fd-askhead-title">{title}</h1>
          {lede ? <div className="fd-askhead-lede">{lede}</div> : null}
        </div>
        {aside ? <div className="fd-askhead-aside">{aside}</div> : null}
      </div>
    </div>
  );
}
