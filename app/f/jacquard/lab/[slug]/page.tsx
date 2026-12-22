import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/jacquard/components/lab/experiment-stage";
import { posters } from "@/flavors/jacquard/components/lab/experiments";
import { TrialLoom } from "@/flavors/jacquard/components/lab/trial-loom";
import { CardHead } from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { getSiteIdentity } from "@/lib/data";
import { personalize } from "@/lib/data/identity";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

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

/** One trial piece: the stage, its tags and how to use it. */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const site = await getSiteIdentity();
  const Poster = posters[experiment.slug];
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <CardHead
        card={4}
        kicker={`Trial ${pad2(n)}`}
        title={experiment.title}
        lede={experiment.description}
        facts={[
          labStatusLabels[experiment.status],
          String(experiment.year),
          experiment.tags.join(" / "),
        ]}
      />
      <div className="mx-auto mt-12 w-full max-w-[90rem] px-gutter">
        <TrialLoom status={experiment.status}>
          <ExperimentStage
            slug={experiment.slug}
            fallback={<Poster />}
            label={personalize(experiment.label, site)}
            hint={experiment.hint}
            className="aspect-[16/10] sm:aspect-[21/9]"
          />
        </TrialLoom>
        <p className="mt-10">
          <Link
            href="/lab"
            className="thread-link inline-flex min-h-11 items-center font-medium"
          >
            ← All trial pieces
          </Link>
        </p>
      </div>
    </Page>
  );
}
