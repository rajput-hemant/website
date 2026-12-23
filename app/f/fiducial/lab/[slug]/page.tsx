import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/fiducial/components/lab/experiment-stage";
import { Page } from "@/flavors/fiducial/components/site/page";
import { pad2 } from "@/flavors/fiducial/lib/collection";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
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

/** One study: the stage, its tags and how to use it. */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <section aria-labelledby="study-title" className="fd-study">
        <div className="fd-study-inner">
          <p aria-hidden className="fd-study-edge">
            <span>Test exposure {pad2(n)}</span>
            <span>{experiment.year}</span>
            <span>Safety film</span>
          </p>
          <div className="fd-study-body">
            <div className="fd-study-caption">
              <h1 id="study-title" className="fd-study-title">
                {experiment.title}
              </h1>
              <div>
                <p className="fd-study-lede">{experiment.description}</p>
                <p className="mt-3 label">{experiment.tags.join(" / ")}</p>
              </div>
            </div>
            <ExperimentStage
              slug={experiment.slug}
              label={experiment.label}
              hint={experiment.hint}
              className="aspect-[16/10] sm:aspect-[21/9]"
            />
            <p className="mt-8">
              <Link href="/lab" className="fd-study-back">
                ← The contact sheet
              </Link>
            </p>
          </div>
        </div>
      </section>
    </Page>
  );
}
