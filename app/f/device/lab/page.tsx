import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/device/components/lab/experiments";
import { Page } from "@/flavors/device/components/site/page";
import { PageHeader } from "@/flavors/device/components/site/page-header";
import { Container } from "@/flavors/device/components/ui/container";
import { pad2 } from "@/flavors/device/lib/product";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The prototype bench: each experiment runs on its own page; the index shows static posters only. */
export default function LabPage() {
  return (
    <Page>
      <PageHeader
        href="/lab"
        title={page.title}
        lede={page.description}
        meta={[{ label: "On the bench", value: pad2(labExperiments.length) }]}
      />
      <Container className="mt-section">
        <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <div className="module rounded-[12px] p-1.5">
                    <div className="aspect-video overflow-hidden rounded-[8px] ring-signal transition-shadow duration-(--duration-ui) fine:group-hover:ring-2">
                      <Poster />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3 label">
                    <span>
                      <span className="figure text-ink">EVT-{pad2(i + 1)}</span>{" "}
                      {experiment.year}
                    </span>
                    <span>{labStatusLabels[experiment.status]}</span>
                  </div>
                  <h2 className="pt-2 text-h3 underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-signal">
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
