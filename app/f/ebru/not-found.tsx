import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/ebru/components/site/page";
import { Container } from "@/flavors/ebru/components/ui/container";
import { pages } from "@/flavors/ebru/content";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * A 404 as a clean bath: the size skimmed and nothing thrown on it, no
 * sheet to pull at this address. The tray alone, its rim and a ticket
 * pasted where the sample would be.
 */
export default function NotFound() {
  return (
    <Page>
      <Container className="pt-[clamp(2.5rem,1rem+4vw,5rem)]">
        <p className="label">Not found · 404</p>
        <h1 className="mt-6 max-w-[16ch] text-title">A clean bath</h1>
        <p className="mt-7 max-w-[40ch] text-lead text-soft">
          No ink was thrown at this address, so there is no sheet to pull. Every
          page of the book is below.
        </p>
      </Container>
      <div className="eb-figure mt-12">
        <div className="eb-stage eb-stage-clean relative aspect-[4/5] w-full overflow-hidden md:aspect-[2/1]">
          <span
            aria-hidden
            className="eb-rim pointer-events-none absolute inset-0"
          />
          <p aria-hidden className="eb-blank">
            <span>No sheet</span>
            <span>Size skimmed · 404</span>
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
