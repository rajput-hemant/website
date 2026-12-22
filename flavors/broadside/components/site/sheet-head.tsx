import * as React from "react";
import { cn } from "@/flavors/broadside/lib/utils";

/**
 * The head of a back page (a letter, an older page of letters, a trial, the
 * proof desk): the folio line, the title set condensed, a line of facts and
 * a double rule. The numbered sheets each set their own heads; this one is
 * for the pages between them.
 */
export function SheetHead({
  folio,
  title,
  lede,
  facts,
  className,
  children,
}: {
  /** The small print over the title, such as "Sheet 06 · Letter 12". */
  folio: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  /** Short facts in one line under the lede. */
  facts?: readonly React.ReactNode[];
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <header
      className={cn(
        "border-b-[6px] border-double border-ink pt-[clamp(1rem,0.5rem+2vw,2.5rem)] pb-6",
        className
      )}
    >
      <p className="meta text-ink">{folio}</p>
      <h1 className="mt-3 max-w-[18ch] text-[clamp(2.75rem,1rem+6vw,7.5rem)] leading-[0.86] [overflow-wrap:anywhere] [font-stretch:76%]">
        {title}
      </h1>
      {lede ? (
        <div className="mt-4 max-w-[52ch] serif text-[clamp(1.25rem,1rem+0.8vw,1.75rem)] leading-snug text-soft">
          {lede}
        </div>
      ) : null}
      {facts && facts.length > 0 ? (
        <p className="mt-4 flex flex-wrap gap-x-3 meta">
          {facts.map((fact, i) => (
            <React.Fragment key={i}>
              {i > 0 ? <span aria-hidden>·</span> : null}
              <span>{fact}</span>
            </React.Fragment>
          ))}
        </p>
      ) : null}
      {children}
    </header>
  );
}
