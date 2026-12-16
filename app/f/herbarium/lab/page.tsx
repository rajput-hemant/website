import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/herbarium/components/lab/experiments";
import { Page } from "@/flavors/herbarium/components/site/page";
import { Container } from "@/flavors/herbarium/components/ui/container";
import { PageHeader } from "@/flavors/herbarium/components/ui/page-header";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The glasshouse: each experiment grows on its own page; the index shows static posters only. */
export default function LabPage() {
  return (
    <Page>
      <PageHeader
        label="Glasshouse"
        title={page.title}
        lede={page.description}
        meta={[{ label: "Under glass", value: String(labExperiments.length) }]}
      />
      <Container className="mt-section">
        <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <div className="sheet p-2">
                    <div className="aspect-video overflow-hidden ring-accent transition-shadow duration-(--duration-ui) fine:group-hover:ring-2">
                      <Poster />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3">
                    <span className="label">
                      Cutting {String(i + 1).padStart(2, "0")} &middot;{" "}
                      {experiment.year}
                    </span>
                    <span className="label">
                      {labStatusLabels[experiment.status]}
                    </span>
                  </div>
                  <h2 className="pt-2 text-h3 underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-accent">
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
