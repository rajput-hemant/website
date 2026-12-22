import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/mission/components/lab/experiment-stage";
import { posters } from "@/flavors/mission/components/lab/experiments";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";
import { Container } from "@/flavors/mission/components/ui/container";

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
      <ManualHead
        section="4.1"
        job={`Ground test · stand GT-${pad2(n)}`}
        title={experiment.title}
        lede={experiment.description}
        facts={[
          { label: "Stand", value: `GT-${pad2(n)}` },
          { label: "Year", value: experiment.year },
          { label: "Result", value: labStatusLabels[experiment.status] },
          { label: "Flown", value: "Never" },
        ]}
      />
      <Container className="mt-12">
        <ExperimentStage
          slug={experiment.slug}
          fallback={<Poster />}
          label={personalize(experiment.label, site)}
          hint={experiment.hint}
          className="aspect-[16/10] sm:aspect-[21/9]"
        />
        <dl className="mt-8 grid gap-x-6 gap-y-4 border-t-2 border-ink pt-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <dt className="label text-ink-faint">Instrumentation</dt>
            <dd className="mt-1 font-mono text-sm tracking-[0.04em] uppercase">
              {experiment.tags.join(" · ")}
            </dd>
          </div>
          <div className="md:col-span-6">
            <dt className="label text-ink-faint">Procedure</dt>
            <dd className="mt-1 text-[0.9375rem] leading-snug text-ink-soft">
              {experiment.hint}
            </dd>
          </div>
          <div className="md:col-span-3 md:text-right">
            <dt className="sr-only">Back</dt>
            <dd>
              <Link
                href="/lab"
                className="rule-link inline-flex min-h-11 items-center font-medium"
              >
                The stand log
              </Link>
            </dd>
          </div>
        </dl>
      </Container>
    </Page>
  );
}
