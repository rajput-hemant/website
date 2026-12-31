import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { Page } from "@/flavors/lens/components/site/page";
import { pages } from "@/flavors/lens/content";
import { indexGlass, pad2 } from "@/flavors/lens/lib/optics";
import { pageView } from "@/flavors/lens/lib/views";

export const metadata: Metadata = {
  title: "Out of focus",
  robots: { index: false },
};

/**
 * A 404 as the empty rack: the frame where a plate should stand, nothing in
 * it but the glass turned edge on, and the scale run out to infinity. Every
 * page is listed under it. Unlike the projects rack it never changes with
 * the motion setting, so its layout is final from the first paint. Every
 * page carries this tree in its data, so the drawn glass's warp is served
 * without its profile and drawn on hydration.
 */
export default function NotFound() {
  return (
    <Page>
      <section
        aria-labelledby="missing-heading"
        className="mx-auto grid max-w-[100rem] gap-x-16 gap-y-10 px-gutter pt-[clamp(2.5rem,1rem+5vw,6rem)] lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-center"
      >
        <div>
          <p className="micro">
            <span className="text-ink">404</span> · No plate at this distance
          </p>
          <h1 id="missing-heading" className="mt-5 -ml-[0.05em] text-title">
            Nothing at this <em>focal point</em>
          </h1>
          <p className="mt-5 max-w-[34ch] text-soft">
            There is no page at this address. Every page on the bench is below.
          </p>
        </div>
        {/* The empty rack: the frame a plate should stand in, the scale at infinity. */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-4">
          <div className="rack-empty w-full">
            <Bench
              route="notfound"
              className="size-full"
              deferWarp
              plate={pageView({
                id: "notfound",
                kicker: "No plate",
                title: "404",
                left: "Out of focus",
                right: `Index ${indexGlass.nd.toFixed(3)}`,
              })}
            />
          </div>
          <p
            aria-hidden
            className="flex flex-col justify-between border-l border-line-strong py-1 pl-2 micro"
          >
            <span>m</span>
            <span className="text-beam">∞</span>
          </p>
        </div>
      </section>
      <nav
        aria-label="Pages on the bench"
        className="mx-auto mt-12 max-w-[100rem] px-gutter"
      >
        <ul className="grid border-t border-ink sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4">
          {pages.map((entry) => (
            <li key={entry.href}>
              <Link
                href={entry.href}
                className="flex min-h-12 items-center gap-4 border-b border-line text-lead transition-colors duration-(--duration-ui) fine:hover:text-beam"
              >
                <span aria-hidden className="w-6 micro">
                  {entry.plate !== null ? pad2(entry.plate) : "00"}
                </span>
                {entry.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Page>
  );
}
