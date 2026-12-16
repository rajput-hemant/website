import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/herbarium/components/site/page";
import { Container } from "@/flavors/herbarium/components/ui/container";
import { pages } from "@/flavors/herbarium/content";

import { getSiteIdentity } from "@/lib/data";

export const metadata: Metadata = {
  title: "No specimen",
  robots: { index: false },
};

/**
 * A 404 as an empty sheet: nothing was ever mounted at this accession, only
 * a seed waiting in its packet. Every page of the herbarium is listed.
 */
export default async function NotFound() {
  const site = await getSiteIdentity();
  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-10 pt-[clamp(2rem,1rem+4vw,5rem)] lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="label">Not found &middot; 404</p>
          <h1 className="mt-5 text-display">
            No specimen at this <em>accession</em>
          </h1>
          <p className="mt-6 max-w-[40ch] text-lead text-soft">
            Nothing was ever collected at this address; the sheet is empty but
            for a seed. Every drawer of the herbarium is below.
          </p>
          <nav aria-label="Pages" className="mt-10">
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
      </Container>
    </Page>
  );
}
