import * as React from "react";
import { cn } from "@/flavors/ringdown/lib/utils";

/**
 * The correspondence as a maker's letter book: its title page across the
 * sheet (the part, the title, and how the book is kept beside them), then
 * the letters in one column at reading measure, the one being written on
 * a blank card.
 */
export function LetterBook({
  part,
  title,
  spine,
  children,
  className,
}: {
  part: string;
  title: React.ReactNode;
  spine?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rd-letters", className)}>
      <header className="rd-letters-spine">
        <div className="rd-letters-spine-in">
          <p className="label">{part}</p>
          <h1 className="rd-letters-title">{title}</h1>
          {spine ? <div className="rd-letters-notes">{spine}</div> : null}
        </div>
      </header>
      <div className="rd-letters-leaves">{children}</div>
    </div>
  );
}
