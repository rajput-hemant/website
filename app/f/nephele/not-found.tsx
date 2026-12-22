import type { Metadata } from "next";
import Link from "next/link";
import { Air } from "@/flavors/nephele/components/ascent/column";
import { Page } from "@/flavors/nephele/components/site/page";
import { Okta } from "@/flavors/nephele/components/station/okta";
import { pages } from "@/flavors/nephele/content";
import { CEILING, reading } from "@/flavors/nephele/lib/ascent";
import { cssVars } from "@/flavors/nephele/lib/utils";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/** The height the observer reads at a missing page: 404 metres. */
const AT = 0.404;

/**
 * A 404 as the ascent's empty state: the column of air at 404 metres with
 * nothing in it to classify, the altimeter reading the address's number
 * and the observer's entry stamped across it: sky clear, no oktas. Then
 * every page, each at its height on the ladder.
 */
export default function NotFound() {
  return (
    <Page>
      <div className="nf-void">
        <header className="nf-void-head">
          <p className="label">Not found · 404</p>
          <h1 className="mt-5 text-title">A clear sky</h1>
          <p className="mt-6 max-w-[36ch] text-lead text-soft">
            The observer climbed to this address and found nothing to classify.
            Every page that remains is listed at its height.
          </p>
          <nav aria-label="Every page" className="nf-void-pages">
            <ol>
              {[...pages]
                .sort((a, b) => b.km - a.km)
                .map((entry) => (
                  <li key={entry.href}>
                    <Link href={entry.href}>
                      <span>{entry.label}</span>
                      <span aria-hidden className="nf-void-km figures">
                        {reading(entry.km)}
                      </span>
                    </Link>
                  </li>
                ))}
            </ol>
          </nav>
        </header>
        <div
          aria-hidden
          className="nf-sky nf-column nf-void-column"
          style={cssVars({
            "--alt-km": String(AT),
            "--alt": (AT / CEILING).toFixed(3),
          })}
        >
          <Air clouds={[]} />
          <div className="nf-altimeter">
            <span className="nf-altimeter-needle" />
            <span className="nf-altimeter-value figures">404 m</span>
            <span className="nf-altimeter-etage">Low étage</span>
          </div>
          <p className="nf-blank">
            <span>Sky clear</span>
            <span className="nf-blank-okta">
              <Okta oktas={0} /> 0 oktas · 404
            </span>
          </p>
        </div>
      </div>
    </Page>
  );
}
