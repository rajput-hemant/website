import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { Rack } from "@/flavors/lens/components/rack/rack";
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
 * page is listed under it.
 */
export default function NotFound() {
  return (
    <Page>
      <Rack
        projects={[]}
        plates={[]}
        head={
          <>
            <p className="micro">
              <span className="text-ink">404</span> · No plate at this distance
            </p>
            <h1 className="mt-5 -ml-[0.05em] text-title">
              Nothing at this <em>focal point</em>
            </h1>
            <p className="mt-5 max-w-[34ch] text-soft">
              There is no page at this address. Every page on the bench is
              below.
            </p>
          </>
        }
        empty={
          <div className="rack-empty">
            <Bench
              route="notfound"
              className="size-full"
              plate={pageView({
                id: "notfound",
                kicker: "No plate",
                title: "404",
                left: "Out of focus",
                right: `Index ${indexGlass.nd.toFixed(3)}`,
              })}
            />
          </div>
        }
      />
      <nav
        aria-label="Every page"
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
