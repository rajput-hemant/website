import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/device/components/site/page";
import { UnitProvider } from "@/flavors/device/components/unit/unit-provider";
import { UnitSlot } from "@/flavors/device/components/unit/unit-slot";
import { pages } from "@/flavors/device/content";
import { programsOf } from "@/flavors/device/lib/product";

import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

export const metadata: Metadata = {
  title: "No signal",
  robots: { index: false },
};

/**
 * A 404 as the configurator with nothing loaded: the unit's display shows a
 * flat line, the readout says no signal, and its memory holds the manual's
 * pages instead of programs.
 */
export default async function NotFound() {
  const programs = programsOf(orderProjectsForCatalog(await getProjects()));
  return (
    <Page>
      <UnitProvider programs={programs}>
        <section
          aria-labelledby="nf-title"
          className="mx-auto grid max-w-[96rem] gap-x-8 gap-y-8 px-gutter pt-6 pb-section lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_minmax(0,18rem)] lg:pt-8 xl:gap-x-12"
        >
          <div className="grid content-start gap-5 lg:col-start-1 lg:row-start-1 lg:self-center">
            <p className="flex items-center gap-2.5 label">
              <span aria-hidden className="led" data-on="" />
              Error 404
            </p>
            <h1
              id="nf-title"
              className="text-display leading-[0.88] tracking-[-0.05em] narrow"
            >
              No signal
            </h1>
            <p className="max-w-[30ch] text-soft">
              Nothing is connected at this address. Load a page from the memory
              instead.
            </p>
            <p
              aria-hidden
              className="glass rounded-[8px] px-3 py-2.5 font-mono text-label tracking-[0.08em] text-dot/80 uppercase"
            >
              P-- / Input: none
            </p>
          </div>
          <figure className="relative m-0 -mx-gutter h-[min(56svh,26rem)] max-lg:order-first sm:mx-0 lg:col-start-2 lg:row-start-1 lg:h-[min(72svh,48rem)]">
            <UnitSlot route="notfound" fill />
          </figure>
          <nav
            aria-labelledby="nf-memory"
            className="lg:col-start-3 lg:row-start-1 lg:self-center"
          >
            <h2
              id="nf-memory"
              className="flex items-center justify-between border-b border-line-strong pb-2 label"
            >
              <span>Memory</span>
              <span className="figure">{pages.length} pages</span>
            </h2>
            <ul className="mt-1">
              {pages.map((entry) => (
                <li key={entry.href} className="memory-row">
                  <Link href={entry.href} className="memory-link">
                    <span className="memory-name">{entry.label}</span>
                    <span className="memory-year">{entry.part}</span>
                  </Link>
                  <span aria-hidden className="memory-no">
                    {entry.section}
                  </span>
                </li>
              ))}
            </ul>
          </nav>
        </section>
      </UnitProvider>
    </Page>
  );
}
