import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { Page } from "@/flavors/lens/components/site/page";
import { Container } from "@/flavors/lens/components/ui/container";
import { pages } from "@/flavors/lens/content";
import { indexGlass, pad2 } from "@/flavors/lens/lib/optics";
import { pageView } from "@/flavors/lens/lib/views";

export const metadata: Metadata = {
  title: "Out of focus",
  robots: { index: false },
};

/** A 404 out of focus: a plate with nothing on it under the glass, and every page listed. */
export default function NotFound() {
  return (
    <Page>
      <Container className="grid gap-x-16 gap-y-12 pt-[clamp(2.5rem,1rem+5vw,6rem)] pb-section lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <p className="flex flex-wrap items-baseline gap-x-3 micro">
            <span className="text-ink">404</span>
            <span aria-hidden className="h-px w-8 self-center bg-line-strong" />
            <span>Out of focus</span>
          </p>
          <h1 className="mt-6 text-display">
            Nothing at this <em className="font-italic">focal point</em>
          </h1>
          <p className="mt-8 max-w-[40ch] text-lead text-soft">
            There is no page at this address. Every page on the bench is below.
          </p>
          <nav aria-label="Pages" className="mt-12">
            <ul className="grid border-t border-line sm:grid-cols-2 sm:gap-x-8">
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
        </div>
        <div className="-mx-gutter lg:col-span-6 lg:mx-0">
          <div className="aspect-square w-full">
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
        </div>
      </Container>
    </Page>
  );
}
