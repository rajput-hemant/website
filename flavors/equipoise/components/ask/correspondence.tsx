import * as React from "react";
import { cn } from "@/flavors/equipoise/lib/utils";

/**
 * The correspondence desk, the furniture of every Ask page: the heading
 * and its notes held in a narrow left column (sticky on wide screens, like
 * a letter rack), the letters themselves on the right on paper.
 */
export function Correspondence({
  part,
  title,
  lede,
  aside,
  children,
  className,
}: {
  part: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto grid max-w-[96rem] gap-x-14 gap-y-10 px-gutter pt-[clamp(2rem,1.5rem+2.5vw,4.5rem)] lg:grid-cols-12",
        className
      )}
    >
      <header className="min-w-0 lg:sticky lg:top-8 lg:col-span-4 lg:self-start">
        <p className="label">{part}</p>
        <h1 className="mt-5 text-[clamp(2.5rem,1.6rem+3.4vw,4.5rem)] leading-[0.95] font-semibold tracking-[-0.04em] [overflow-wrap:anywhere]">
          {title}
        </h1>
        {lede ? (
          <div className="mt-6 max-w-[36ch] text-lead text-soft">{lede}</div>
        ) : null}
        {aside}
      </header>
      <div className="min-w-0 lg:col-span-8">{children}</div>
    </div>
  );
}
