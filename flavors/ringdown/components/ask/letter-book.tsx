import * as React from "react";
import { cn } from "@/flavors/ringdown/lib/utils";

/**
 * The correspondence as a maker's letter book: a narrow spine on the left
 * that holds the book's label and how it is kept (it stays in view beside
 * the letters on a wide screen), and the letters themselves on the right,
 * each on its own ruled leaf.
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
          {spine}
        </div>
      </header>
      <div className="rd-letters-leaves">{children}</div>
    </div>
  );
}
