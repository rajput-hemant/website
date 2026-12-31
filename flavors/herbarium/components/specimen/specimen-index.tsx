"use client";

import * as React from "react";
import Link from "next/link";
import {
  phenologyWords,
  roman,
  type SheetData,
} from "@/flavors/herbarium/lib/herbarium";
import { cn } from "@/flavors/herbarium/lib/utils";

import { useMotionOn } from "@/components/semantic/use-root-data";

import { SpecimenSheet } from "./specimen-sheet";

/**
 * The specimens on show: a short index of sheets beside the open one.
 * Choosing an entry lays its sheet on the bench and grows its plant from
 * seed. The entries are toggle buttons (one pressed); each also links to
 * its full sheet.
 */
export function SpecimenIndex({
  sheets,
  flora,
  intro,
  className,
}: {
  sheets: readonly SheetData[];
  flora: string;
  /** The page's own heading and lede, set above the index. */
  intro: React.ReactNode;
  className?: string;
}) {
  const [chosen, setChosen] = React.useState(0);
  const sheet = sheets[chosen] ?? sheets[0];
  const id = React.useId();
  const motion = useMotionOn();
  const benchRef = React.useRef<HTMLDivElement>(null);
  // Stacked (a phone, a narrow window), the sheet is below the list: a pick
  // brings it up into view, so the plant is seen growing.
  const pick = (i: number) => {
    setChosen(i);
    const bench = benchRef.current;
    if (!bench || window.matchMedia("(min-width: 64rem)").matches) return;
    const top = bench.getBoundingClientRect().top;
    if (top > 0 && top < window.innerHeight * 0.35) return;
    bench.scrollIntoView({
      block: "start",
      behavior: motion ? "smooth" : "auto",
    });
  };
  if (!sheet) return null;
  return (
    <div className={cn("grid gap-x-10 gap-y-10 lg:grid-cols-12", className)}>
      <div className="flex flex-col lg:col-span-5">
        {intro}
        <div className="mt-12 lg:mt-14">
          <p id={`${id}-label`} className="label">
            On the bench: {sheets.length} of the collection
          </p>
          <ul
            aria-labelledby={`${id}-label`}
            className="mt-3 border-t border-line-strong"
          >
            {sheets.map((s, i) => (
              <li key={s.slug} className="border-b border-line">
                <button
                  type="button"
                  aria-pressed={i === chosen}
                  onClick={() => pick(i)}
                  className="group grid min-h-14 w-full grid-cols-[4.75rem_minmax(0,1fr)_auto] items-baseline gap-x-3 py-3 text-left"
                >
                  <span className="label whitespace-nowrap figures group-aria-pressed:text-accent">
                    Tab. {roman(s.n)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-lead leading-tight group-aria-pressed:text-ink fine:group-hover:text-accent">
                      {s.name}
                    </span>
                    <span className="block truncate binomial text-sm text-soft">
                      {s.genus} {s.epithet}
                    </span>
                  </span>
                  <span className="label">
                    {phenologyWords[s.phenology].word}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* On paper the open sheet is cut down so its caption stays with it. */}
      <div
        ref={benchRef}
        className="scroll-mt-4 lg:col-span-7 print:w-[30rem] print:max-w-full print:break-inside-avoid"
      >
        <SpecimenSheet sheet={sheet} flora={flora} route="home" />
        <p className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-soft">
          <span>{sheet.tagline}</span>
          <Link
            href={`/projects/${sheet.slug}`}
            className="label text-accent underline decoration-current underline-offset-[0.35em] fine:hover:text-ink"
          >
            Open the sheet for {sheet.name}
          </Link>
        </p>
      </div>
    </div>
  );
}
