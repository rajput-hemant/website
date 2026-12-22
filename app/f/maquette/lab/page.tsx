import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/maquette/components/lab/experiments";
import { Page } from "@/flavors/maquette/components/site/page";
import { Container } from "@/flavors/maquette/components/ui/container";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Test massing: each experiment runs on its own page; the index shows static posters only. */
export default function LabPage() {
  return (
    <Page>
      <Container className="pt-[clamp(1.5rem,0.75rem+2.5vw,3rem)]">
        <p className="caps">Room 03 · Test massing</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-b border-line pb-5">
          <h1 className="-ml-[0.04em] text-display tracking-[-0.035em]">
            {page.title}
          </h1>
          <p className="max-w-[40ch] font-display text-lead tracking-[-0.005em]">
            {page.description}
          </p>
        </div>
        <p className="mt-3 num">
          {labExperiments.length} foam test{" "}
          {labExperiments.length === 1 ? "block" : "blocks"} on the bench,
          each run on its own page
        </p>
      </Container>
      <Container className="mt-12">
        <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <div className="mq-foam p-2">
                    <div className="aspect-video overflow-hidden ring-cut transition-shadow duration-(--duration-ui) fine:group-hover:ring-2">
                      <Poster />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3">
                    <span className="num">
                      Test {pad2(i + 1)} · {experiment.year}
                    </span>
                    <span className="num">
                      {labStatusLabels[experiment.status]}
                    </span>
                  </div>
                  <h2 className="pt-2 text-h3 leading-tight font-normal tracking-[-0.01em] transition-colors duration-(--duration-ui) fine:group-hover:text-cut">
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
