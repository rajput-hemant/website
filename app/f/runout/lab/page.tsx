import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/runout/components/lab/experiments";
import { Page } from "@/flavors/runout/components/site/page";
import { Container } from "@/flavors/runout/components/ui/container";
import { PageHeader } from "@/flavors/runout/components/ui/page-header";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Outtakes: each experiment runs on its own page; the index shows static posters only. */
export default function LabPage() {
  return (
    <Page>
      <PageHeader
        number={3}
        kicker="Outtakes"
        title={page.title}
        lede={page.description}
        meta={[{ label: "Takes", value: String(labExperiments.length) }]}
      />
      <Container className="mt-[clamp(3rem,2rem+3vw,5rem)]">
        <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <div className="bg-sunk p-1.5">
                    <div className="aspect-video overflow-hidden ring-accent transition-shadow duration-(--duration-ui) fine:group-hover:ring-1">
                      <Poster />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3">
                    <span className="mono">
                      Take {String(i + 1).padStart(2, "0")} · {experiment.year}
                    </span>
                    <span className="mono">
                      {labStatusLabels[experiment.status]}
                    </span>
                  </div>
                  <h2 className="pt-2 text-h3 transition-colors duration-(--duration-ui) fine:group-hover:text-accent">
                    {experiment.title}
                  </h2>
                  <p className="pt-1.5 text-sm text-soft">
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
