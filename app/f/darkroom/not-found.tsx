import type { Metadata } from "next";
import Link from "next/link";
import { frameNumber } from "@/flavors/darkroom/components/site/nav-links";
import { Page } from "@/flavors/darkroom/components/site/page";
import { Art } from "@/flavors/darkroom/components/ui/art";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { pages } from "@/flavors/darkroom/content";
import { ROLL, STOCK } from "@/flavors/darkroom/lib/roll";

export const metadata: Metadata = {
  title: "Fogged frame",
  robots: { index: false },
};

/**
 * A 404 as the contact sheet's empty state: light got into the box, so the
 * frame you asked for came up fogged. Every page on the roll is still on
 * the strip below it, each a frame you can open.
 */
export default function NotFound() {
  return (
    <Page>
      <Container className="pt-[clamp(2rem,1rem+4vw,5rem)]">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
          <div>
            <p className="edge">
              Roll {ROLL} <span aria-hidden>/</span> Fogged frame{" "}
              <span aria-hidden>/</span> 404
            </p>
            <h1 className="mt-4 text-display">Nothing came up on this frame</h1>
          </div>
          <p className="max-w-[40ch] text-lead text-soft lg:pb-3">
            There is no page at this address; light got into the box. Every page
            on the roll is still on the strip below.
          </p>
        </div>

        <div aria-hidden className="fogged mt-12 perfs px-2 py-6.5">
          <div className="relative aspect-[3/1] overflow-hidden bg-img-lo sm:aspect-[5/1]">
            <Art archetype="hills" seed={3} />
          </div>
        </div>

        <nav aria-label="Pages on the roll" className="mt-10">
          <ol className="perfs grid grid-cols-2 gap-1.5 px-2 py-6.5 sm:grid-cols-4">
            {pages.map((entry) => (
              <li key={entry.href}>
                <Link
                  href={entry.href}
                  className="grid min-h-24 content-between bg-img-lo p-3 text-img-hi ring-grease transition-shadow duration-(--duration-ui) fine:hover:ring-2"
                >
                  <span aria-hidden className="edge text-[0.6875rem] text-img-hi opacity-80">
                    {frameNumber(entry.key)} / {entry.job}
                  </span>
                  <span className="text-lg leading-none font-bold tracking-[-0.02em]">
                    {entry.label}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <p aria-hidden className="mt-2 edge text-[0.6875rem]">
            {STOCK}, fogged in the box
          </p>
        </nav>
      </Container>
    </Page>
  );
}
