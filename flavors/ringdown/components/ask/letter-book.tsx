import * as React from "react";
import { cn } from "@/flavors/ringdown/lib/utils";

/**
 * The correspondence as a maker's letter book: its title page across the
 * sheet (the part, the title, and how the book is kept beside them, with
 * the book's instrument at full size beside them when it has one), then
 * the letters in one column at reading measure, the one being written on
 * a blank card.
 */
export function LetterBook({
  part,
  title,
  spine,
  figure,
  children,
  className,
}: {
  part: string;
  title: React.ReactNode;
  spine?: React.ReactNode;
  /** The book's instrument, at full size on its title page. */
  figure?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rd-letters", className)}>
      <header
        className="rd-letters-spine"
        data-figure={figure ? "" : undefined}
      >
        <div className="rd-letters-spine-in">
          <p className="label">{part}</p>
          <h1 className="rd-letters-title">{title}</h1>
          {spine ? <div className="rd-letters-notes">{spine}</div> : null}
        </div>
        {figure ? <div className="rd-letters-figure">{figure}</div> : null}
      </header>
      <div className="rd-letters-leaves">{children}</div>
    </div>
  );
}
