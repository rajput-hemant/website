import * as React from "react";
import { cn } from "@/flavors/drawing-set/lib/utils";

/**
 * A quiet document link; its text is usually the address itself, so print
 * shows the URL directly. On screen its padding makes it 24px tall to touch.
 */
export function ResumeLink({ className, ...props }: React.ComponentProps<"a">) {
  return (
    <a
      className={cn(
        "py-[5px] underline decoration-line underline-offset-[0.2em] transition-colors print:py-0 fine:hover:text-ink fine:hover:decoration-accent",
        className
      )}
      {...props}
    />
  );
}
