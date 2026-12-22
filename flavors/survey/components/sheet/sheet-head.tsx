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
  className?: string;
}) {
  const revised = await getRevised();
  return (
    <header className={cn("pt-8 sm:pt-10", className)}>
      <Container className="grid gap-x-12 gap-y-8 pb-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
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
          </p>
          <div className="mt-4 flex items-end justify-between gap-6">
            <h1 className="spaced min-w-0 text-title tracking-[0.16em] wrap-anywhere sm:tracking-[0.22em]">
              {title}
            </h1>
            {mark}
          </div>
          {lede ? (
            <p className="mt-4 max-w-[52ch] font-serif text-lg text-ink-soft italic">
              {lede}
            </p>
          ) : null}
          {facts?.length ? (
            <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="caps text-ink-faint">{fact.label}</dt>
                  <dd className="mt-1 text-sm font-medium tabular-nums">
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
