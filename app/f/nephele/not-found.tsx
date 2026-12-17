import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/nephele/components/site/page";
import { Container } from "@/flavors/nephele/components/ui/container";
import { pages } from "@/flavors/nephele/content";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * A 404 as a clear sky: the observer looked up at this address and there
 * was nothing to classify. The stage alone, its sky and its scale, with
 * the entry stamped as an observer records an empty sky: nil, no oktas.
 */
export default function NotFound() {
  return (
    <Page>
      <Container className="pt-[clamp(2.5rem,1rem+4vw,5rem)]">
        <p className="label">Not found · 404</p>
        <h1 className="mt-6 max-w-[16ch] text-title">A clear sky</h1>
        <p className="mt-7 max-w-[40ch] text-lead text-soft">
          The observer looked up at this address and found nothing to classify.
          Every page that remains is below.
        </p>
      </Container>
      <div className="nf-figure mt-12">
        <div className="nf-stage relative aspect-[4/5] w-full overflow-hidden md:aspect-[2/1]">
          <p aria-hidden className="nf-blank">
            <span>Sky clear</span>
            <span>0 oktas · 404</span>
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
