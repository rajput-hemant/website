import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/press/components/lab/experiments";
import { Block as Container } from "@/flavors/press/components/sheet/block";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";
import { ITEM } from "@/flavors/press/lib/scene/views";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Test sheets: each experiment runs on its own page; the index shows static posters only. */
export default function LabPage() {
  return (
    <Page>
      <InnerSheet
        route="lab"
        sheet={4}
        caption="Fig. 2  The press prints the test you point at."
        head={
          <SheetHead
            sheet={4}
            job="Test sheets"
            title={page.title}
            lede={page.description}
            facts={[
              { label: "On the stone", value: String(labExperiments.length) },
            ]}
          />
        }
      >
        <Container className="mt-part">
          <ul className="grid gap-12 px-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {labExperiments.map((experiment, i) => {
              const Poster = posters[experiment.slug];
              return (
                // A lone test takes the whole sheet, its proof cropped wide, instead of leaving two thirds blank.
                <li
                  key={experiment.slug}
                  className="only:sm:col-span-2 lg:only:col-span-3 only:[&_.aspect-video]:sm:aspect-[21/9]"
                >
                  <Link
                    href={`/lab/${experiment.slug}`}
                    data-scene-item={`${ITEM.test}:${i}`}
                    data-tilt
                    data-cursor="Run the test"
                    className="registers crop-marks group block"
                  >
                    <div className="tilt bg-sheet p-3 shadow-sheet">
                      <div className="aspect-video overflow-hidden">
                        <Poster />
                      </div>
                      <div className="flex items-center justify-between gap-3 px-1 pt-4">
                        <span className="slug">
                          Test {pad2(i + 1)} &nbsp;/&nbsp; {experiment.year}
                        </span>
                        <span className="slug">
                          {labStatusLabels[experiment.status]}
                        </span>
                      </div>
                      <h2 className="px-1 pt-2 text-h3 tracking-[-0.02em] underline decoration-transparent decoration-3 underline-offset-[0.2em] fine:group-hover:decoration-pink">
                        {experiment.title}
                      </h2>
                      <p className="px-1 pt-1.5 pb-2 text-sm text-ink-soft">
                        {experiment.description}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </InnerSheet>
    </Page>
  );
}
