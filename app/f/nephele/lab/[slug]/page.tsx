import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/nephele/components/lab/experiment-stage";
import { Page } from "@/flavors/nephele/components/site/page";
import { pad2 } from "@/flavors/nephele/lib/collection";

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
 * One instrument on the bench, out of its case: the study running in a
 * bezel, with its card beside it (what it measures and how to read it).
 */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <div className="nf-bench">
        <header className="nf-bench-head">
          <p className="label">
            <Link
              href="/lab"
              className="inline-flex min-h-11 items-center fine:hover:text-accent"
            >
              The instrument room
            </Link>{" "}
            <span aria-hidden>/</span> Instrument No. {pad2(n)}
          </p>
          <h1 className="text-title">{experiment.title}</h1>
        </header>
        <div className="nf-bench-grid">
          <div className="nf-bezel">
            <ExperimentStage
              slug={experiment.slug}
              label={experiment.label}
              hint={experiment.hint}
              className="aspect-[16/10] sm:aspect-[3/2]"
            />
          </div>
          <aside aria-label="The instrument's card" className="nf-bench-card">
            <p className="text-lead">{experiment.description}</p>
            <dl className="nf-bench-rows">
              <div>
                <dt className="label">Measures</dt>
                <dd>{experiment.tags.join(", ")}</dd>
              </div>
              <div>
                <dt className="label">Made</dt>
                <dd className="figures">{experiment.year}</dd>
              </div>
              <div>
                <dt className="label">State</dt>
                <dd>{labStatusLabels[experiment.status]}</dd>
              </div>
              <div>
                <dt className="label">To read it</dt>
                <dd>{experiment.hint}</dd>
              </div>
            </dl>
            <p className="mt-8">
              <Link href="/lab" className="nf-atlas-back label">
                Back to the instrument room
              </Link>
            </p>
          </aside>
        </div>
      </div>
    </Page>
  );
}
