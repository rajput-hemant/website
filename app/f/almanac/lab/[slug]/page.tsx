import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/almanac/components/lab/experiment-stage";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import { actionLinkClass } from "@/flavors/almanac/components/ui/link-class";
import { pad2 } from "@/flavors/almanac/lib/almanac";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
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

/**
 * One instrument mounted for its trial: the stage across the page, and
 * under it the trial sheet (what it is, how it is mounted, how to work it).
 */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <div className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
        <RunningHead
          href="/lab"
          part={`Instruments on trial · No. ${pad2(n)}`}
          folio={labStatusLabels[experiment.status]}
        />
        <h1 className="mt-6 text-display">{experiment.title}</h1>
        <div className="mt-8">
          <ExperimentStage
            slug={experiment.slug}
            label={experiment.label}
            hint={experiment.hint}
            className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-[21/9]"
          />
        </div>

        <section
          aria-labelledby="trial-heading"
          className="mt-12 grid gap-x-14 gap-y-8 border-t-2 border-ink pt-6 lg:grid-cols-12"
        >
          <h2 id="trial-heading" className="caps lg:col-span-3">
            The trial sheet
          </h2>
          <p className="max-w-[44ch] text-lead lg:col-span-5">
            {experiment.description}
          </p>
          <dl className="grid grid-cols-[7rem_minmax(0,1fr)] content-start border-t border-ink figures lg:col-span-4">
            <dt className="border-b border-line py-1.5 caps">Number</dt>
            <dd className="border-b border-line py-1.5">{pad2(n)}</dd>
            <dt className="border-b border-line py-1.5 caps">Year</dt>
            <dd className="border-b border-line py-1.5">{experiment.year}</dd>
            <dt className="border-b border-line py-1.5 caps">State</dt>
            <dd className="border-b border-line py-1.5">
              {labStatusLabels[experiment.status]}
            </dd>
            <dt className="border-b border-line py-1.5 caps">Mounting</dt>
            <dd className="border-b border-line py-1.5 mono text-soft">
              {experiment.tags.join(" / ")}
            </dd>
          </dl>
        </section>
        <p className="mt-10">
          <Link href="/lab" className={actionLinkClass}>
            ← The register of instruments
          </Link>
        </p>
      </div>
    </Page>
  );
}
