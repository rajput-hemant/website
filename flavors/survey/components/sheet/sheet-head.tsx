import * as React from "react";
import { Container } from "@/flavors/survey/components/ui/container";
import { getRevised, sheetNumber } from "@/flavors/survey/lib/sheet";
import { cn } from "@/flavors/survey/lib/utils";

import { AdjoiningSheets } from "./adjoining-sheets";

/**
 * A page's top margin as a map's: the sheet line (number, this page's place
 * on the survey, its grid square), the title in spaced capitals and a note
 * in italic, set flush to the top, with the adjoining-sheets diagram in the
 * margin beside it. No scene sits here: each page places its own ground.
 */
export async function SheetHead({
  current,
  place,
  title,
  lede,
  grid,
  facts,
  mark,
  children,
  compact = false,
  ledeClassName,
  className,
}: {
  /** This page's public path, shaded in the diagram. */
  current: string | null;
  /** What this page is on the survey ("Gazetteer"). */
  place: string;
  title: string;
  lede?: React.ReactNode;
  /** A six-figure grid ref, when the page has one square. */
  grid?: string | undefined;
  /** Marginal facts, label and value, as a sheet's marginal information. */
  facts?: { label: string; value: React.ReactNode }[];
  /** A mark set beside the title, such as an entry's benchmark. */
  mark?: React.ReactNode;
  children?: React.ReactNode;
  /** A smaller title and the facts on the sheet line, for a page whose subject must show on arrival. */
  compact?: boolean;
  ledeClassName?: string;
  className?: string;
}) {
  const revised = await getRevised();
  return (
    <header className={cn(compact ? "pt-6" : "pt-6 sm:pt-10", className)}>
      <Container
        className={cn(
          "grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-y-8",
          compact ? "pb-5" : "pb-6 lg:pb-8"
        )}
      >
        <div className="min-w-0">
          <p className="caps flex flex-wrap gap-x-3 gap-y-1 text-ink-faint">
            <span>{sheetNumber(revised)}</span>
            <span aria-hidden>·</span>
            <span className="text-ink-soft">{place}</span>
            {grid ? (
              <>
                <span aria-hidden>·</span>
                <span className="text-water tabular-nums">Grid {grid}</span>
              </>
            ) : null}
            {compact
              ? facts?.map((fact) => (
                  <React.Fragment key={fact.label}>
                    <span aria-hidden>·</span>
                    <span>
                      <span className="text-ink tabular-nums">
                        {fact.value}
                      </span>{" "}
                      {fact.label}
                    </span>
                  </React.Fragment>
                ))
              : null}
          </p>
          <div
            className={cn(
              "flex items-end justify-between gap-6",
              compact ? "mt-2" : "mt-4"
            )}
          >
            <h1
              className={cn(
                "spaced min-w-0 tracking-[0.16em] wrap-anywhere sm:tracking-[0.22em]",
                compact ? "text-h2" : "text-title"
              )}
            >
              {title}
            </h1>
            {mark}
          </div>
          {lede ? (
            <p
              className={cn(
                "font-serif text-ink-soft italic",
                compact
                  ? "mt-2 max-w-[90ch] text-base"
                  : "mt-3 max-w-[52ch] text-lg sm:mt-4",
                ledeClassName
              )}
            >
              {lede}
            </p>
          ) : null}
          {facts?.length && !compact ? (
            // On a phone each fact is one line, label then value.
            <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 sm:mt-6 sm:gap-x-10 sm:gap-y-3">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="max-sm:flex max-sm:items-baseline max-sm:gap-2"
                >
                  <dt className="caps text-ink-faint">{fact.label}</dt>
                  <dd className="text-sm font-medium tabular-nums sm:mt-1">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          {children}
        </div>
        <AdjoiningSheets current={current} className="self-start" />
      </Container>
      <Container>
        <div aria-hidden className="border-b-[1.5px] border-rule-strong" />
      </Container>
    </header>
  );
}
