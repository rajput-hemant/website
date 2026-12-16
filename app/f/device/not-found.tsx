import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/device/components/site/page";
import { Container } from "@/flavors/device/components/ui/container";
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

/** A 404 as a unit with no signal: the display shows a flat line, and every page is listed. */
export default async function NotFound() {
  const programs = programsOf(orderProjectsForCatalog(await getProjects()));
  return (
    <Page>
      <UnitProvider programs={programs}>
        <Container className="grid gap-x-12 gap-y-10 pt-[clamp(2rem,1rem+4vw,5rem)] lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="flex items-center gap-2.5 label">
              <span aria-hidden className="led" data-on="" />
              Error 404, no signal
            </p>
            <h1 className="mt-5 text-display narrow">No signal</h1>
            <p className="mt-6 max-w-[40ch] text-lead text-soft">
              Nothing is connected at this address. Every section of the manual
              is below.
            </p>
            <nav aria-label="Pages" className="mt-10">
              <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-6">
                {pages.map((entry) => (
                  <li key={entry.href}>
                    <Link
                      href={entry.href}
                      className="flex min-h-12 items-center gap-3 border-b border-line text-lead font-medium transition-colors duration-(--duration-ui) fine:hover:text-signal-ink"
                    >
                      <span
                        aria-hidden
                        className="w-8 figure text-label-lg text-faint"
                      >
                        {entry.section}
                      </span>
                      {entry.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="max-lg:order-first lg:col-span-6">
            <UnitSlot route="notfound" />
          </div>
        </Container>
      </UnitProvider>
    </Page>
  );
}
