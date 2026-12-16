import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/enfilade/components/lab/experiments";
import { Container } from "@/flavors/enfilade/components/primitives/container";
import { PageHeader } from "@/flavors/enfilade/components/primitives/page-header";
import { Page } from "@/flavors/enfilade/components/site/page";
import { pad2 } from "@/flavors/enfilade/lib/gallery";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The project space: each study runs on its own page; the index shows static posters only. */
export default function LabPage() {
  return (
    <Page>
      <PageHeader
        gallery="III"
        room="Project space"
        title={page.title}
        lede={page.description}
        meta={[{ label: "Studies", value: String(labExperiments.length) }]}
      />
      <Container className="mt-section">
        <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <div className="panel p-2">
                    <div className="aspect-video overflow-hidden rounded-[2px] ring-patina transition-shadow duration-(--duration-ui) fine:group-hover:ring-2">
                      <Poster />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3">
                    <span className="smallcaps">
                      Study {pad2(i + 1)} · {experiment.year}
                    </span>
                    <span className="smallcaps">
                      {labStatusLabels[experiment.status]}
                    </span>
                  </div>
                  <h2 className="pt-2 work-title text-[2rem] leading-tight underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-patina">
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
