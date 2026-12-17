import type { Metadata } from "next";
import Link from "next/link";
import { Engraving } from "@/flavors/ringdown/components/harmonograph/engraving";
import { Page } from "@/flavors/ringdown/components/site/page";
import { Container } from "@/flavors/ringdown/components/ui/container";
import { pages } from "@/flavors/ringdown/content";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * A 404 as a blank card: the pen came down on the table and the pendulums
 * were still, so nothing was drawn. The engraving alone, static, so it
 * needs no scene and prints.
 */
export default function NotFound() {
  return (
    <Page>
      <Container className="pt-[clamp(2.5rem,1rem+4vw,5rem)]">
        <p className="label">Not found · 404</p>
        <h1 className="mt-6 max-w-[16ch] text-title">A blank card</h1>
        <p className="mt-7 max-w-[40ch] text-lead text-soft">
          The pen came down at this address and the pendulums were still, so
          nothing was drawn. Every page that remains is below.
        </p>
      </Container>
      <div className="rd-figure mt-12">
        <div className="rd-stage relative aspect-[4/5] w-full overflow-hidden md:aspect-[2/1]">
          <div aria-hidden className="absolute inset-0">
            <Engraving
              shape="wide"
              id="blank-wide"
              count={0}
              focus={-1}
              className="max-md:hidden"
            />
            <Engraving
              shape="tall"
              id="blank-tall"
              count={0}
              focus={-1}
              className="md:hidden"
            />
          </div>
          <p aria-hidden className="rd-blank">
            <span>Blank</span>
            <span>404</span>
          </p>
        </div>
      </div>
      <Container>
        <nav aria-label="Pages" className="mt-14">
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
      </Container>
    </Page>
  );
}
