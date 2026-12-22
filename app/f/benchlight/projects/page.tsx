import type { Metadata } from "next";
import { Page } from "@/flavors/benchlight/components/site/page";
import { Wall } from "@/flavors/benchlight/components/wall/wall";
import {
  capital,
  collection,
  plural,
  yearSpan,
} from "@/flavors/benchlight/lib/collection";
import { FILLS, metres } from "@/flavors/benchlight/lib/neon/sign";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const READING: { term: string; reading: string }[] = [
  {
    term: "The gas and glass, from the status",
    reading:
      "Active work is neon in clear glass, red-orange. Maintained work is argon with a drop of mercury, blue. Work in progress is the same gas through a warm white phosphor; archived work glows green through canary glass.",
  },
  {
    term: "The bore, from the tools",
    reading:
      "A project naming two tools or fewer is bent in 10 mm tube, three or four in 12 mm, five or more in 15 mm.",
  },
  {
    term: "The legend, from the name",
    reading:
      "The name is bent in one line, or two, from a single-line letter; a name too long for two lines is bent as a monogram of its initials.",
  },
  {
    term: "A swash, for a feature",
    reading:
      "A featured project carries a swash under its name in a second gas, on its own pair of electrodes.",
  },
  {
    term: "Back-bends, painted out",
    reading:
      "Where the tube passes from one stroke to the next it drops behind the face and is painted black, as a bender blocks out the runs that should not show.",
  },
];

/**
 * The wall: every job hung as a sign in the dark, lit by the reader's own
 * light, with the work order that says how each sign was specified
 * folded away at its foot.
 */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.signs.length;
  const fills = new Set(c.signs.map((sign) => sign.fill.key)).size;
  const tube = c.signs.reduce((sum, sign) => sum + sign.stats.tube, 0);
  return (
    <Page>
      <Wall c={c} headingId="wall-heading">
        <p className="bn-wall-kicker">The back wall · {yearSpan(c)}</p>
        <h1 id="wall-heading" className="bn-wall-title">
          {page.title}
        </h1>
        <p className="bn-wall-note">
          {count > 0
            ? `${capital(plural(count, "sign"))} hung in the dark, ${metres(tube)} of glass in ${fills} of ${Object.keys(FILLS).length} gases. The only light is yours: point at a sign, or tab to its tag, and it strikes.`
            : page.description}
        </p>
      </Wall>

      <section
        aria-labelledby="order-heading"
        className="mx-auto mt-[clamp(3rem,2rem+3vw,5rem)] w-full max-w-[96rem] px-gutter"
      >
        <details className="bn-order">
          <summary className="bn-order-summary">
            <span className="label">The work order</span>
            <h2 id="order-heading" className="text-h3">
              How a sign is specified
            </h2>
          </summary>
          <dl className="bn-order-list">
            {READING.map((row) => (
              <div key={row.term} className="print-keep">
                <dt className="text-ink">{row.term}</dt>
                <dd className="mt-1 text-soft">{row.reading}</dd>
              </div>
            ))}
          </dl>
        </details>
      </section>
    </Page>
  );
}
