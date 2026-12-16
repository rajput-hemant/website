import type { Metadata } from "next";
import Link from "next/link";
import { StaticPlate } from "@/flavors/almanac/components/plate/static-plate";
import { Page } from "@/flavors/almanac/components/site/page";
import { Container } from "@/flavors/almanac/components/ui/container";
import { pages } from "@/flavors/almanac/content";
import { catalogue, roman } from "@/flavors/almanac/lib/almanac";
import { VOID_AIM } from "@/flavors/almanac/lib/plate";
import { epoch, formatDec, formatRa } from "@/flavors/almanac/lib/sky";

import { getProjects } from "@/lib/data";

export const metadata: Metadata = {
  title: "No catalogued object",
  robots: { index: false },
};

/** A 404 as an empty patch of sky: nothing catalogued at these coordinates, and every plate listed. */
export default async function NotFound() {
  const projects = await getProjects();
  return (
    <Page>
      <Container className="grid gap-x-14 gap-y-10 pt-[clamp(1.75rem,1rem+3vw,4rem)] lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-5">
          <p className="caps">Not found · 404</p>
          <h1 className="rule-double mt-3 text-display">
            No object at these <em>coordinates</em>
          </h1>
          <p className="mt-6 max-w-[34ch] italic-serif text-lead text-soft">
            The plate was pointed at α {formatRa(VOID_AIM.ra)}, δ{" "}
            {formatDec(VOID_AIM.dec)} and found only field stars. Every plate of
            the almanac is listed below.
          </p>
          <nav aria-label="Plates" className="mt-10">
            <ul className="grid border-t border-ink sm:grid-cols-2 sm:gap-x-6">
              {pages.map((entry) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className="flex min-h-12 items-baseline gap-3 border-b border-line py-2 text-lead transition-colors duration-(--duration-ui) fine:hover:text-accent"
                  >
                    <span aria-hidden className="w-10 italic-serif text-faint">
                      {entry.plate > 0 ? roman(entry.plate) : "·"}
                    </span>
                    {entry.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <StaticPlate
          projects={catalogue(projects)}
          plate="0"
          epoch={epoch(new Date())}
          className="min-w-0 lg:col-span-7"
        />
      </Container>
    </Page>
  );
}
