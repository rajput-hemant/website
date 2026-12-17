import * as React from "react";
import { cn } from "@/flavors/press/lib/utils";

/** A block of an inner sheet: the sheet's column already sets the measure and gutter. */
export function Block({
  as: Tag = "div",
  className,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  as?: "div" | "section" | "nav" | "article" | "aside";
}) {
  return <Tag className={cn("min-w-0", className)} {...props} />;
}
