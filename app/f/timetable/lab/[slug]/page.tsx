import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/timetable/components/lab/experiment-stage";
import { ExperimentPoster } from "@/flavors/timetable/components/lab/poster";
import { Canopy } from "@/flavors/timetable/components/site/furniture";
import { Page } from "@/flavors/timetable/components/site/page";
import { Container, Tag } from "@/flavors/timetable/components/ui";
import { labDescription } from "@/flavors/timetable/content";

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
    description: labDescription(experiment),
    path: `/lab/${experiment.slug}`,
  });
}

/** One experiment on its own platform: the stage, its tags and how to use it. */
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
      {/* The stage runs its own canvas, so the mini board stays a drawing. */}
      <Canopy
        platform="3"
        kicker={`Experiment ${pad2(n)}`}
        title={experiment.title}
        lede={labDescription(experiment)}
        scene="experiment"
        board={`Exp ${pad2(n)}|${experiment.status === "live" ? "Live" : ""}`}
        live={false}
      >
        <div className="mt-6 flex flex-wrap gap-2">
          {experiment.tags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </div>
      </Canopy>
      <Container className="mt-12">
        <ExperimentStage
          slug={experiment.slug}
          fallback={<ExperimentPoster slug={experiment.slug} />}
          label={personalize(experiment.label, site)}
          hint={experiment.hint}
          className="aspect-[16/10] sm:aspect-[21/9]"
        />
        <p className="mt-10">
          <Link
            href="/lab"
            className="inline-flex min-h-11 items-center gap-2 border-b-2 border-current leading-none font-bold"
          >
            <span aria-hidden>←</span> All experiments
          </Link>
        </p>
      </Container>
    </Page>
  );
}
