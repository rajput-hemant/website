import type { Metadata } from "next";
import Link from "next/link";
import { SectionSign } from "@/flavors/benchlight/components/bench/section-sign";
import { Page } from "@/flavors/benchlight/components/site/page";
import { pages } from "@/flavors/benchlight/content";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * A 404 is the wall's empty state: a bare pair of hooks and the clean
 * patch of brick where a sign once hung, with a dead "404" (bent, never
 * pumped, cold in any light) propped below it. The reader's torch still
 * searches the wall. Every room of the shop is listed beneath.
 */
export default function NotFound() {
  return (
    <Page>
      <section
        aria-labelledby="lost-heading"
        data-bn-wall=""
        className="bn-wall bn-lost relative isolate overflow-hidden"
      >
        <span aria-hidden data-bn-torch="" className="bn-torch" />
        <div className="relative z-[2] mx-auto grid w-full max-w-[96rem] gap-x-16 gap-y-10 px-gutter lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center">
          <div aria-hidden className="bn-empty-hook">
            <span className="bn-empty-patch" />
            <SectionSign section="lost" className="bn-dead bn-lost-sign" />
          </div>
          <div>
            <p className="bn-wall-kicker">Not found · 404</p>
            <h1 id="lost-heading" className="bn-wall-title bn-lost-title">
              Nothing hangs here
            </h1>
            <p className="bn-wall-note">
              No job was ever bent for this address, so there is nothing on the
              hooks to light. Every room of the shop is below.
            </p>
          </div>
        </div>
      </section>
      <nav
        aria-label="Pages"
        className="mx-auto mt-12 w-full max-w-[96rem] px-gutter"
      >
        <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-4">
          {pages.map((entry) => (
            <li key={entry.href}>
              <Link
                href={entry.href}
                className="flex min-h-14 items-center justify-between gap-3 border-b border-line text-lead transition-colors duration-(--duration-ui) fine:hover:text-accent"
              >
                {entry.label}
                <span aria-hidden className="label">
                  {entry.part}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Page>
  );
}
