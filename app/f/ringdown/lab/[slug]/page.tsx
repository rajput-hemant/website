import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/ringdown/components/lab/experiment-stage";
import { Page } from "@/flavors/ringdown/components/site/page";
import { actionLinkClass } from "@/flavors/ringdown/components/ui/link-class";
import { roman } from "@/flavors/ringdown/lib/harmonograph/figure";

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
 * One experiment on the bench: the stage wide, and beside it the
 * notebook's protocol (apparatus, method, result) and the way back.
 */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <div className="rd-expt">
        <header className="rd-expt-head">
          <p className="label">
            Experiments · Expt. {roman(n)} · {experiment.year}
          </p>
          <h1 className="rd-lab-title">{experiment.title}</h1>
        </header>
        <ExperimentStage
          slug={experiment.slug}
          label={experiment.label}
          hint={experiment.hint}
          className="rd-expt-stage aspect-[4/3] sm:aspect-[16/10]"
        />
        <aside aria-label="Protocol" className="rd-expt-protocol">
          <dl className="rd-expt-list">
            <div>
              <dt className="label">Aim</dt>
              <dd>{experiment.description}</dd>
            </div>
            <div>
              <dt className="label">Method</dt>
              <dd>{experiment.hint}</dd>
            </div>
            <div>
              <dt className="label">Apparatus</dt>
              <dd>{experiment.tags.join(", ")}</dd>
            </div>
            <div>
              <dt className="label">Result</dt>
              <dd>{labStatusLabels[experiment.status]}</dd>
            </div>
          </dl>
          <p className="mt-8">
            <Link href="/lab" className={actionLinkClass}>
              ← The notebook
            </Link>
          </p>
        </aside>
      </div>
    </Page>
  );
}
