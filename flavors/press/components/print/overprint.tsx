import * as React from "react";
import { cn } from "@/flavors/press/lib/utils";

type OverprintProps = {
  as?: "h1" | "h2" | "h3" | "p" | "span";
  children: React.ReactNode;
  /** Plates arrive far apart and snap into register as the title scrolls in. */
  snap?: boolean;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, "children" | "className">;

/**
 * The same words on two plates, pink over blue, out of register until
 * something pulls them in. The blue plate is the real text. The pink one is
 * hidden from assistive tech and cannot be selected; when the words are a
 * plain string it is drawn from `data-text` by CSS, so copy and find in page
 * see the title once.
 */
export function Overprint({
  as: Tag = "span",
  children,
  snap = false,
  className,
  ...props
}: OverprintProps) {
  const text =
    typeof children === "string" || typeof children === "number"
      ? String(children)
      : null;
  return (
    <Tag className={cn("ovp", snap && "snap-in", className)} {...props}>
      {text !== null ? (
        <span className="p1" aria-hidden data-text={text} />
      ) : (
        <span className="p1" aria-hidden>
          {children}
        </span>
      )}
      <span className="p2">{children}</span>
    </Tag>
  );
}
