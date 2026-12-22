import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/herbarium/components/site/page";
import { pages } from "@/flavors/herbarium/content";

import { getSiteIdentity } from "@/lib/data";

export const metadata: Metadata = {
  title: "No specimen",
  robots: { index: false },
};

/**
 * A 404 as the key's dead end: the couplet that brought you here has no
 * specimen at the end of its lead, and the sheet beside it is empty but for
 * a seed. Every page of the cabinet is listed, as the way back in.
 */
export default async function NotFound() {
  const site = await getSiteIdentity();
  return (
    <Page>
      <div className="mx-auto grid w-full max-w-[96rem] gap-x-12 gap-y-10 px-gutter pt-[clamp(2rem,1rem+4vw,5rem)] lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="label">Not found &middot; 404</p>
          <h1 className="mt-5 text-display">
            No specimen at this <em>accession</em>
          </h1>
          <p className="mt-6 max-w-[40ch] text-lead text-soft">
            Nothing was ever collected at this address. The key ends here:
          </p>
          <div className="mt-6 border-y border-line-strong py-2">
            <p className="key-line">
              <span className="key-line__no figures">404a.</span>
              <span className="key-line__text">
                The page is filed in this cabinet
                <span className="key-line__gloss"> (it has a tab)</span>
              </span>
              <span aria-hidden className="key-line__dots" />
              <span className="key-line__to">below</span>
            </p>
            <p className="key-line">
              <span className="key-line__no figures">b.</span>
              <span className="key-line__text">
                The page was never collected
                <span className="key-line__gloss"> (this address)</span>
              </span>
              <span aria-hidden className="key-line__dots" />
              <span className="key-line__end">Not accessioned</span>
            </p>
          </div>
          <nav aria-label="Every page in the cabinet" className="mt-8">
            <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-6">
              {pages.map((entry) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className="flex min-h-12 items-baseline gap-3 border-b border-line py-3 text-lead transition-colors duration-(--duration-ui) fine:hover:text-accent"
                  >
                    {entry.label}
                    <span className="label">{entry.job}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="lg:col-span-5">
          <div className="sheet mx-auto grid aspect-[3/4] max-w-[26rem] grid-rows-[auto_1fr_auto] p-6">
            <div className="flex justify-between">
              <p className="label">Herbarium {site.initials}</p>
              <p className="label">Tab. nulla</p>
            </div>
            <svg
              aria-hidden
              focusable="false"
              viewBox="-60 -40 120 80"
              className="plate mx-auto w-1/3 self-center"
            >
              <path
                className="blade"
                data-tone="dried"
                d="M-38 0C-38-20-18-30 6-29C28-28 40-14 40 1C40 18 22 28-2 28C-24 28-38 17-38 0Z"
              />
              <path className="line" d="M-26 4C-14 12 12 14 30 2" />
              <path
                className="line"
                data-tone="soft"
                d="M22-18C26-15 28-12 28-8"
              />
              <ellipse cx="31" cy="-4" rx="2.4" ry="4" className="line" />
            </svg>
            <div className="grid justify-items-end gap-3">
              <p className="stamp">
                <span>Not accessioned</span>
                <span>Herb. {site.initials}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
