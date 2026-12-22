import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/ebru/components/site/page";
import { pages } from "@/flavors/ebru/content";
import { cssVars } from "@/flavors/ebru/lib/utils";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * A 404 as the fan deck's empty state: no sheet was pulled for this
 * address, so the fan holds only blank cards, each lettered with a page of
 * the book. Point at one (or tab to it) and it lifts; it is a plain link.
 */
export default function NotFound() {
  return (
    <Page>
      <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
        <div className="eb-deck">
          <nav aria-label="Every page of the book" className="eb-fan-wrap">
            <div
              className="eb-fan eb-fan-blank"
              style={cssVars({
                "--n": String(pages.length),
                "--spread": "0.86",
              })}
            >
              <ol className="eb-blades">
                {pages.map((entry) => (
                  <li key={entry.href} className="eb-blade">
                    <span aria-hidden className="eb-blade-face">
                      <span className="eb-blade-tab">
                        <span className="eb-ticket-no">{entry.part}</span>
                      </span>
                      <span
                        className="eb-blade-blank"
                        style={cssVars({ "--pot-ink": entry.pot.ink })}
                      />
                    </span>
                    <Link href={entry.href} className="eb-blade-link">
                      <span className="eb-blade-name">{entry.label}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <span aria-hidden className="eb-rivet" />
            </div>
          </nav>
          <div>
            <p className="label">Not found · 404</p>
            <h1 className="mt-5 text-title">No sheet in the fan</h1>
            <p className="mt-6 max-w-[38ch] text-lead text-soft">
              No ink was thrown at this address, so there is no sample to pull.
              The fan holds a blank card for every page of the book.
            </p>
            <p className="mt-8">
              <Link href="/projects" className="eb-open press">
                Open the samples <span aria-hidden>→</span>
              </Link>
            </p>
          </div>
        </div>
      </div>
    </Page>
  );
}
