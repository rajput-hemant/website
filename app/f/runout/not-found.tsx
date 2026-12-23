import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/runout/components/site/page";
import { pages } from "@/flavors/runout/content";
import { imprint } from "@/flavors/runout/lib/release";

import { getSiteIdentity } from "@/lib/data";

export const metadata: Metadata = {
  title: "Not in the catalogue",
  robots: { index: false },
};

/**
 * A 404 as an empty crate: the divider for this address stands in it with
 * nothing filed behind, and every page of the label is listed beside it.
 */
export default async function NotFound() {
  const site = await getSiteIdentity();
  const letters = imprint(site.initials);
  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <div className="empty-desk">
          <div aria-hidden className="crate crate-empty">
            <div className="empty-divider">
              <span className="empty-divider-tab mono">{letters} 404</span>
            </div>
            <div className="crate-front">
              <span className="mono">0 releases</span>
            </div>
          </div>
          <div>
            <p className="mono">
              <span className="text-ink">{letters} 404</span> · Not in the
              catalogue
            </p>
            <h1 className="mt-4 text-title">An empty crate</h1>
            <p className="mt-4 max-w-[38ch] text-lead text-soft">
              Nothing was ever filed at this address. Every page of the label is
              on the shelf, and here.
            </p>
            <nav aria-label="Every page" className="mt-8">
              <ul className="empty-pages">
                {pages.map((entry) => (
                  <li key={entry.href}>
                    <Link href={entry.href}>
                      <span aria-hidden className="mono">
                        {entry.key === "h" ? "00" : entry.key.padStart(2, "0")}
                      </span>
                      <span>{entry.label}</span>
                      <span aria-hidden className="mono">
                        {entry.job}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </Page>
  );
}
