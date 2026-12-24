import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/herbarium/components/lab/experiments";
import { Vasculum } from "@/flavors/herbarium/components/lab/vasculum";
import { Page } from "@/flavors/herbarium/components/site/page";
import { cuttingOf, seasonsOf } from "@/flavors/herbarium/lib/cuttings";
import { yearNow } from "@/flavors/herbarium/lib/herbarium";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The glasshouse: each experiment is a cutting raised in its own cold
 * frame, a glass case whose lid lifts when you point at it. The index
 * shows each frame's still (its poster) and a pot label; the live cutting
 * grows on its own page. Above them, the vasculum the cuttings came in.
 */
export default function LabPage() {
  const year = yearNow();
  const cuttings = labExperiments.map((e) => cuttingOf(e, year));
  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)]">
        <header className="grid gap-x-10 gap-y-3 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="label">
              Glasshouse &middot; {labExperiments.length} under glass
            </p>
            <h1 className="mt-4 text-title">
              Cuttings <em>under glass</em>
            </h1>
          </div>
          <p className="max-w-[40ch] text-soft lg:col-span-5">
            {page.description}
          </p>
        </header>
        {cuttings.length > 0 ? (
          <div className="mt-10">
            <Vasculum cuttings={cuttings} seasons={seasonsOf(cuttings)} />
          </div>
        ) : null}
        <ul className="glasshouse mt-12">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link
                  href={`/lab/${experiment.slug}`}
                  className="cold-frame-link group"
                >
                  <span aria-hidden className="cold-frame">
                    <span className="cold-frame__bed">
                      <Poster />
                    </span>
                    <span className="cold-frame__lid" />
                  </span>
                  <span className="pot-label">
                    <span className="label">
                      Cutting {String(i + 1).padStart(2, "0")} &middot;{" "}
                      {experiment.year} &middot;{" "}
                      {labStatusLabels[experiment.status]}
                    </span>
                    <span className="mt-1.5 block text-h3 fine:group-hover:text-accent">
                      {experiment.title}
                    </span>
                    <span className="mt-1 block text-sm text-soft">
                      {experiment.description}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
