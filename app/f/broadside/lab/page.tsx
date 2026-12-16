import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/broadside/components/lab/experiments";
import { Page } from "@/flavors/broadside/components/site/page";
import { Container } from "@/flavors/broadside/components/ui/container";
import { PageHeader } from "@/flavors/broadside/components/ui/page-header";
import { pad2 } from "@/flavors/broadside/lib/plates";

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
        n="03"
        kicker="Lab"
        title={page.title}
        lede={page.description}
        meta={[{ label: "On the bench", value: String(labExperiments.length) }]}
      />
      <Container className="mt-section">
        <ul
          className={
            labExperiments.length > 1
              ? "grid gap-10 sm:grid-cols-2 lg:grid-cols-3"
              : "grid gap-10 lg:grid-cols-12"
          }
        >
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li
                key={experiment.slug}
                className={
                  labExperiments.length > 1 ? undefined : "lg:col-span-7"
                }
              >
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <div className="plate rounded-[3px] p-2">
                    <div className="aspect-video overflow-hidden rounded-[2px] ring-signal transition-shadow duration-(--duration-ui) fine:group-hover:ring-2">
                      <Poster />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3">
                    <span className="meta">
                      Trial {pad2(i + 1)} · {experiment.year}
                    </span>
                    <span className="meta">
                      {labStatusLabels[experiment.status]}
                    </span>
                  </div>
                  <h2 className="pt-2 text-[1.75rem] leading-tight underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-signal">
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
