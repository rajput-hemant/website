import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/lens/components/lab/experiment-stage";
import { Page } from "@/flavors/lens/components/site/page";
import { Container } from "@/flavors/lens/components/ui/container";
import { actionLinkClass } from "@/flavors/lens/components/ui/link-class";
import { PageHeader } from "@/flavors/lens/components/ui/page-header";
import { pad2 } from "@/flavors/lens/lib/optics";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

const listPage = sitePage("/lab");

export function generateStaticParams() {
  return labExperiments.map((experiment) => ({ slug: experiment.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/f/lens/lab/[slug]">): Promise<Metadata> {
  const experiment = getLabExperiment((await params).slug);
  if (!experiment) return {};
  return pageMetadata({
    title: `${experiment.title} · ${listPage.title}`,
    description: experiment.description,
    path: `/lab/${experiment.slug}`,
  });
}

/** One trial on the bench: the stage, its tags and how to use it. */
export default async function LabExperimentPage({
  params,
}: PageProps<"/f/lens/lab/[slug]">) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <PageHeader
        plate="03"
        kicker={`Trial ${pad2(n)}`}
        title={experiment.title}
        lede={experiment.description}
      >
        <p className="mt-8 micro">{experiment.tags.join(" / ")}</p>
      </PageHeader>
      <Container className="mt-14 pb-section">
        <ExperimentStage
          slug={experiment.slug}
          label={experiment.label}
          hint={experiment.hint}
          className="aspect-[4/5] sm:aspect-[21/9]"
        />
        <p className="mt-10">
          <Link href="/lab" className={actionLinkClass}>
            <span aria-hidden>←</span> All trials
          </Link>
        </p>
      </Container>
    </Page>
  );
}
