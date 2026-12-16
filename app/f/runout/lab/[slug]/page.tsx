import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/runout/components/lab/experiment-stage";
import { Page } from "@/flavors/runout/components/site/page";
import { Container } from "@/flavors/runout/components/ui/container";
import { actionLinkClass } from "@/flavors/runout/components/ui/link-class";
import { PageHeader } from "@/flavors/runout/components/ui/page-header";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

const listPage = sitePage("/lab");

export function generateStaticParams() {
  return labExperiments.map((experiment) => ({ slug: experiment.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/f/runout/lab/[slug]">): Promise<Metadata> {
  const experiment = getLabExperiment((await params).slug);
  if (!experiment) return {};
  return pageMetadata({
    title: `${experiment.title} · ${listPage.title}`,
    description: experiment.description,
    path: `/lab/${experiment.slug}`,
  });
}

/** One outtake: the stage, its tags and how to use it. */
export default async function LabExperimentPage({
  params,
}: PageProps<"/f/runout/lab/[slug]">) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <PageHeader
        number={3}
        kicker={`Outtakes / Take ${String(n).padStart(2, "0")}`}
        title={experiment.title}
        lede={experiment.description}
      >
        <p className="mt-6 mono">{experiment.tags.join(" / ")}</p>
      </PageHeader>
      <Container className="mt-12">
        <ExperimentStage
          slug={experiment.slug}
          label={experiment.label}
          hint={experiment.hint}
          className="aspect-[16/10] sm:aspect-[21/9]"
        />
        <p className="mt-10">
          <Link href="/lab" className={actionLinkClass}>
            <span aria-hidden>← </span>All outtakes
          </Link>
        </p>
      </Container>
    </Page>
  );
}
