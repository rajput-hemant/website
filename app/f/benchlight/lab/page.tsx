import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/benchlight/components/lab/experiments";
import { PegSwing } from "@/flavors/benchlight/components/lab/peg-swing";
import { ShopHead } from "@/flavors/benchlight/components/shop/shop-head";
import { Page } from "@/flavors/benchlight/components/site/page";
import { pad2 } from "@/flavors/benchlight/lib/collection";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Test pieces, hung on the pegboard over the pump bench: each study a
 * small framed piece on two pegs with its label tied beneath, which swings
 * as a hand brushes past. Each runs on its own page; here they are
 * posters only.
 */
export default function LabPage() {
  return (
    <Page>
      <ShopHead
        sign="lab"
        line={["Test pieces", `${labExperiments.length} on the board`]}
        title={page.title}
        lede={page.description}
      />
      <div className="mx-auto mt-[clamp(2.5rem,2rem+2vw,4rem)] w-full max-w-[96rem] px-gutter">
        <ul
          className="bn-pegboard"
          data-count={Math.min(labExperiments.length, 3)}
        >
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug} className="bn-piece">
                <span aria-hidden className="bn-pegs" />
                <Link
                  href={`/lab/${experiment.slug}`}
                  className="bn-piece-link"
                >
                  <span className="bn-piece-frame">
                    <span className="block aspect-video overflow-hidden">
                      <Poster />
                    </span>
                  </span>
                  <span className="bn-piece-label">
                    <span className="bn-piece-no">
                      Test piece {pad2(i + 1)} · {experiment.year} ·{" "}
                      {labStatusLabels[experiment.status]}
                    </span>
                    <span className="bn-piece-title">{experiment.title}</span>
                    <span className="bn-piece-text">
                      {experiment.description}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <PegSwing />
      </div>
    </Page>
  );
}
