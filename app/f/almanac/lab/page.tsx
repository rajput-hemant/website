import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/almanac/components/lab/experiments";
import { Page } from "@/flavors/almanac/components/site/page";
import { Container } from "@/flavors/almanac/components/ui/container";
import { PageHeader } from "@/flavors/almanac/components/ui/page-header";
import { pad2 } from "@/flavors/almanac/lib/almanac";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Instruments on trial: each experiment runs on its own page; the index shows static posters only. */
export default function LabPage() {
  return (
    <Page>
      <PageHeader
        href="/lab"
        title={page.title}
        lede={page.description}
        meta={[{ label: "On trial", value: String(labExperiments.length) }]}
      />
      <Container className="mt-section">
        <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <div className="border border-ink p-[5px]">
                    <div className="aspect-video overflow-hidden outline-accent transition-[outline-width] duration-(--duration-ui) fine:group-hover:outline-2">
                      <Poster />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3">
                    <span className="mono text-faint">
                      Instrument {pad2(i + 1)} · {experiment.year}
                    </span>
                    <span className="caps">
                      {labStatusLabels[experiment.status]}
                    </span>
                  </div>
                  <h2 className="pt-2 text-h3 underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-accent">
                    {experiment.title}
                  </h2>
                  <p className="pt-1.5 text-soft">{experiment.description}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </Page>
  );
}
