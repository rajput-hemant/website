import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/drawing-set/components/lab/experiment-stage";
import { ExperimentPoster } from "@/flavors/drawing-set/components/lab/poster";
import { SheetHead } from "@/flavors/drawing-set/components/sheet/sheet-head";
import { Page } from "@/flavors/drawing-set/components/site";
import { Container, Tag } from "@/flavors/drawing-set/components/ui";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { getSiteIdentity } from "@/lib/data";
import { personalize } from "@/lib/data/identity";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const listPage = sitePage("/lab");

export function generateStaticParams() {
  return labExperiments.map((experiment) => ({ slug: experiment.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) return {};
  return pageMetadata({
    title: `${experiment.title} · ${listPage.title}`,
    description: experiment.description,
    path: `/lab/${experiment.slug}`,
  });
}

/** One experiment: its own canvas (or the static fallback), tags and caption. */
export default async function LabExperimentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const site = await getSiteIdentity();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <Container className="pb-section">
        <SheetHead
          sheet="03"
          kind={`Study ${pad2(n)} · ${listPage.title}`}
          title={experiment.title}
          note={experiment.description}
        />

        <div className="mt-4 flex flex-wrap gap-1.5">
          {experiment.tags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </div>

        <div className="mt-10">
          <ExperimentStage
            slug={experiment.slug}
            fallback={<ExperimentPoster slug={experiment.slug} />}
            label={personalize(experiment.label, site)}
            hint={experiment.hint}
            className="aspect-[16/10] border border-line bg-sheet-deep sm:aspect-[21/9]"
          />
        </div>
      </Container>
    </Page>
  );
}
