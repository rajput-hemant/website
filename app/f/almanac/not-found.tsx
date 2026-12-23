import type { Metadata } from "next";
import Link from "next/link";
import { PlanisphereSvg } from "@/flavors/almanac/components/planisphere/planisphere-svg";
import { Page } from "@/flavors/almanac/components/site/page";
import { Container } from "@/flavors/almanac/components/ui/container";
import { pages } from "@/flavors/almanac/content";
import { roman } from "@/flavors/almanac/lib/almanac";
import { discTurn, ringSlots } from "@/flavors/almanac/lib/planisphere";
import { VOID_AIM } from "@/flavors/almanac/lib/plate";
import { formatDec, formatRa, generateSky } from "@/flavors/almanac/lib/sky";

export const metadata: Metadata = {
  title: "No catalogued object",
  robots: { index: false },
};

/** The planisphere with no figures on it: field stars only. */
const EMPTY = generateSky([]);
const NO_FIGURES = new Set<number>();

/** A 404 as an empty planisphere: nothing catalogued at these coordinates, and every plate listed. */
export default function NotFound() {
  return (
    <Page>
      <Container className="grid gap-x-14 gap-y-10 pt-[clamp(1.75rem,1rem+3vw,4rem)] lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-5">
          <p className="caps">Not found · 404</p>
          <h1 className="rule-double mt-3 text-display">
            No object at these <em>coordinates</em>
          </h1>
          <p className="mt-6 max-w-[34ch] italic-serif text-lead text-soft">
            The planisphere was turned to α {formatRa(VOID_AIM.ra)}, δ{" "}
            {formatDec(VOID_AIM.dec)} and found only field stars: no figure is
            catalogued there. Every plate of the almanac is listed below.
          </p>
          <nav aria-label="Every plate" className="mt-10">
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
        <figure className="m-0 min-w-0 lg:col-span-7">
          <PlanisphereSvg
            sky={EMPTY}
            slots={ringSlots(EMPTY)}
            lst={VOID_AIM.ra}
            turn={discTurn(VOID_AIM.ra)}
            up={NO_FIGURES}
            className="mx-auto block h-auto w-full max-w-[min(100%,calc(100svh-10rem))]"
          />
          <figcaption className="mt-3 text-center caps">
            The disc turned to α {formatRa(VOID_AIM.ra)}: nothing above the
            horizon but field stars
          </figcaption>
        </figure>
      </Container>
    </Page>
  );
}
