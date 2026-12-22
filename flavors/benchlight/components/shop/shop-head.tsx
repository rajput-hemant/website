import * as React from "react";
import {
  SectionSign,
  type Section,
} from "@/flavors/benchlight/components/bench/section-sign";
import { cn } from "@/flavors/benchlight/lib/utils";

/**
 * The head of a room in the shop: its small sign hung over the door (when
 * it has one), the line on the door (what the room is and a fact or two),
 * the room's name and a sentence. No columns, no scene beside it: the
 * room's own furniture follows.
 */
export function ShopHead({
  line,
  title,
  lede,
  sign,
  children,
  className,
}: {
  line: readonly React.ReactNode[];
  title: React.ReactNode;
  lede?: React.ReactNode;
  sign?: Section | undefined;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(2rem,1rem+3vw,4rem)]",
        className
      )}
    >
      {sign ? <SectionSign section={sign} className="bn-door-sign" /> : null}
      <p className="bn-job-line">
        {line.map((item, i) => (
          <span key={i}>{item}</span>
        ))}
      </p>
      <h1 className="bn-bench-title">{title}</h1>
      {lede ? (
        <div className="mt-3 max-w-[52ch] text-lead text-soft">{lede}</div>
      ) : null}
      {children}
    </div>
  );
}
