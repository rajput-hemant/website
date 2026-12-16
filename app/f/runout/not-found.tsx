import type { Metadata } from "next";
import Link from "next/link";
import { StageArt } from "@/flavors/runout/components/art/stage-art";
import { Page } from "@/flavors/runout/components/site/page";
import { Container } from "@/flavors/runout/components/ui/container";
import { pages } from "@/flavors/runout/content";
import { imprint } from "@/flavors/runout/lib/release";

import { getSiteIdentity } from "@/lib/data";

export const metadata: Metadata = {
  title: "Not in the catalogue",
  robots: { index: false },
};

/** A 404 as an empty sleeve: nothing to slide out, and every page listed. */
export default async function NotFound() {
  const site = await getSiteIdentity();
  const letters = imprint(site.initials);
  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-10 pt-[clamp(2.5rem,1.5rem+4vw,6rem)] lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <p className="mono">
            <span className="text-ink">{letters} 404</span>{" "}
            <span aria-hidden>/</span> Not in the catalogue
          </p>
          <h1 className="mt-6 text-display">An empty sleeve</h1>
          <p className="mt-8 max-w-[38ch] text-lead text-soft">
            Nothing was ever pressed at this address. Every page of the label is
            listed below.
          </p>
          <nav aria-label="Pages" className="mt-10">
            <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-6">
              {pages.map((entry) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className="flex min-h-12 items-center gap-3 border-b border-line text-lead transition-colors duration-(--duration-ui) fine:hover:text-accent"
                  >
                    <span aria-hidden className="w-8 mono">
                      {entry.key === "h" ? "00" : entry.key.padStart(2, "0")}
                    </span>
                    {entry.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="lg:col-span-6">
          <StageArt
            empty
            spec={{
              // The position that gives a pale sleeve with an aperture.
              n: 28,
              title: "Not in the catalogue",
              catalogue: `${letters} 404`,
              year: null,
              seed: 404,
              tracks: { A: [], B: [] },
              matrix: { A: "", B: "" },
              artist: site.name,
              imprint: letters,
              live: false,
            }}
            className="aspect-[1925/1140] w-full"
          />
        </div>
      </Container>
    </Page>
  );
}
