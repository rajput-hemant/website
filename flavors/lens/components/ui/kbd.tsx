import * as React from "react";
import { cn } from "@/flavors/lens/lib/utils";

export function Kbd({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-[5px] px-1.5 font-mono text-[0.6875rem] leading-none text-soft shadow-[inset_0_0_0_1px_var(--color-line-strong)]",
        className
      )}
      {...props}
    />
  );
}
