import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/press/components/lab/experiment-stage";
import { posters } from "@/flavors/press/components/lab/experiments";
import {
  AccentRollerPoster,
  LeverPoster,
} from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { Page } from "@/flavors/press/components/site/page";
import { Container } from "@/flavors/press/components/ui/container";
import { PageHeader } from "@/flavors/press/components/ui/page-header";
import { pad2 } from "@/flavors/press/lib/proof";
import { VIEW } from "@/flavors/press/lib/scene/views";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { getSiteIdentity } from "@/lib/data";
import { personalize } from "@/lib/data/identity";
import { pageMetadata } from "@/lib/metadata";

const listPage = sitePage("/lab");

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return labExperiments.map((experiment) => ({ slug: experiment.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const experiment = getLabExperiment((await params).slug);
  if (!experiment) return {};
  return pageMetadata({
    title: `${experiment.title} · ${listPage.title}`,
    description: experiment.description,
    path: `/lab/${experiment.slug}`,
  });
}

/** One test sheet: the stage, its tags and how to use it. */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const site = await getSiteIdentity();
  const Poster = posters[experiment.slug];
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <PageHeader
        sheet={4}
        kicker={`Test ${pad2(n)}`}
        title={experiment.title}
        lede={experiment.description}
        scene="experiment"
      >
        <p className="mt-6 slug">{experiment.tags.join(" / ")}</p>
        <div className="mt-6 flex items-end gap-6">
          {/* A start lever that throws with the run, and a roller inked in the accent. */}
          <ViewSlot
            id={VIEW.lever}
            className="h-20 w-24"
            poster={<LeverPoster />}
          />
          <ViewSlot
            id={VIEW.accentRoller}
            className="size-12"
            poster={<AccentRollerPoster />}
          />
        </div>
      </PageHeader>
      <Container className="mt-12 px-[calc(var(--spacing-gutter)+0.875rem)]">
        <ExperimentStage
          slug={experiment.slug}
          fallback={<Poster />}
          label={personalize(experiment.label, site)}
          hint={experiment.hint}
          className="aspect-[16/10] sm:aspect-[21/9]"
        />
        <p className="mt-10">
          <Link
            href="/lab"
            className="inline-flex min-h-11 items-center font-bold underline decoration-pink decoration-2 underline-offset-[0.3em]"
          >
            ← All test sheets
          </Link>
        </p>
      </Container>
    </Page>
  );
}
