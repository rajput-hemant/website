import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { posters } from "@/flavors/lens/components/lab/experiments";
import { Page } from "@/flavors/lens/components/site/page";
import { Container } from "@/flavors/lens/components/ui/container";
import { PageHeader } from "@/flavors/lens/components/ui/page-header";
import { pad2 } from "@/flavors/lens/lib/optics";
import { borrowed, pageView } from "@/flavors/lens/lib/views";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The bench: each experiment runs on its own page; the index shows static posters only. */
export default function LabPage() {
  return (
    <Page>
      <PageHeader
        plate="03"
        kicker="Bench"
        title={page.title}
        lede={page.description}
        meta={[{ label: "Trials", value: String(labExperiments.length) }]}
        bench={
          <Bench
            route="lab"
            className="size-full"
            plate={pageView({
              id: "lab",
              kicker: "Plate 03 · Bench",
              title: page.title,
              left: `${labExperiments.length} trials`,
              right: "Crown glass",
              ...borrowed("lab", "wip"),
            })}
          />
        }
      />
      <Container className="mt-section pb-section">
        <ul className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <div className="sheet rounded-[14px] p-1.5">
                    <div className="aspect-video overflow-hidden rounded-[10px] transition-[filter] duration-(--duration-ui) fine:group-hover:brightness-105">
                      <Poster />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-4">
                    <span className="micro">
                      Trial {pad2(i + 1)} · {experiment.year}
                    </span>
                    <span className="micro">
                      {labStatusLabels[experiment.status]}
                    </span>
                  </div>
                  <h2 className="pt-2 text-h3 font-light transition-colors duration-(--duration-ui) fine:group-hover:text-beam">
                    {experiment.title}
                  </h2>
                  <p className="pt-2 text-[0.9375rem] text-soft">
                    {experiment.description}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </Page>
  );
}
