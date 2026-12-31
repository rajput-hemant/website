import * as React from "react";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { ROLL } from "@/flavors/darkroom/lib/roll";
import { cn } from "@/flavors/darkroom/lib/utils";

/**
 * How a page in this edition is titled: one row, written along the top of
 * the work like the label on a darkroom box. Its frame on the roll and what
 * it is in the darkroom, the title, a line, and the facts. No scene column:
 * each page's own object follows it, full width.
 */
export function TitleRow({
  frame,
  kicker,
  title,
  lede,
  facts,
  className,
}: {
  /** `▸06`, or null for a page off the roll. */
  frame: string | null;
  kicker: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  facts?: { label: string; value: React.ReactNode }[];
  className?: string;
}) {
  return (
    <Container className={cn("pt-[clamp(1.5rem,1rem+2vw,3rem)]", className)}>
      {/* Fixed tracks, never sized from the text, so late faces move nothing. */}
      <div className="grid gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end xl:grid-cols-[minmax(0,1fr)_28rem_14rem]">
        <div className="min-w-0">
          <p className="edge">
            Roll {ROLL}
            {frame ? (
              <>
                {" "}
                <span aria-hidden>/</span> {frame}
              </>
            ) : null}{" "}
            <span aria-hidden>/</span> {kicker}
          </p>
          <h1 className="mt-3 -ml-[0.04em] text-title [overflow-wrap:anywhere]">
            {title}
          </h1>
        </div>
        {lede ? (
          <div className="max-w-[31rem] text-lead text-soft lg:pb-1">
            {lede}
          </div>
        ) : (
          <span />
        )}
        {facts && facts.length > 0 ? (
          <dl className="flex flex-wrap gap-x-7 gap-y-2 lg:col-span-2 lg:pb-1.5 xl:col-span-1">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="edge">{fact.label}</dt>
                <dd className="font-semibold">{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </Container>
  );
}
