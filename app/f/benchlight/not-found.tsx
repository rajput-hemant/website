import type { Metadata } from "next";
import Link from "next/link";
import { SectionSign } from "@/flavors/benchlight/components/bench/section-sign";
import { Page } from "@/flavors/benchlight/components/site/page";
import { Container } from "@/flavors/benchlight/components/ui/container";
import { pages } from "@/flavors/benchlight/content";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * A 404 as a dead sign: "404" bent and left on the pattern, never pumped,
 * so it stays cold in either light. Every page of the shop is below.
 */
export default function NotFound() {
  return (
    <Page>
      <Container className="pt-[clamp(2.5rem,1rem+4vw,5rem)]">
        <p className="label">Not found · 404</p>
        <h1 className="mt-6 max-w-[16ch] text-title">Nothing on the bench</h1>
        <p className="mt-7 max-w-[40ch] text-lead text-soft">
          No job was ever bent for this address, so there is nothing to light.
          Every page of the shop is below.
        </p>
      </Container>
      <Container className="mt-12">
        <SectionSign section="lost" className="bn-dead max-w-[40rem]" />
      </Container>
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
