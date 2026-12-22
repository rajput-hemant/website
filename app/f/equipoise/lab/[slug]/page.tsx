import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/equipoise/components/lab/experiment-stage";
import { Page } from "@/flavors/equipoise/components/site/page";
import { actionLinkClass } from "@/flavors/equipoise/components/ui/link-class";
import { pad2 } from "@/flavors/equipoise/lib/collection";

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
 * One study taken down from the rail and hung on its own: the stage on its
 * cords (how to use it beneath), and the wall label beside it: number,
 * title, year, status and what it is made of.
 */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <div className="eq-rail-wall">
        <div className="mx-auto grid max-w-[96rem] gap-x-12 gap-y-10 px-gutter pt-[clamp(2.5rem,1.5rem+3vw,5rem)] pb-[clamp(2.5rem,1.5rem+3vw,5rem)] lg:grid-cols-12">
          <div className="eq-rail-item min-w-0 lg:col-span-8">
            <span aria-hidden className="eq-cords" />
            <ExperimentStage
              slug={experiment.slug}
              label={experiment.label}
              hint={experiment.hint}
              className="eq-hung-picture aspect-[16/10] sm:aspect-[16/9]"
            />
          </div>
          <aside
            aria-labelledby="study-title"
            className="lg:col-span-4 lg:self-end"
          >
            <div className="eq-paper p-6">
              <p className="label figures">
                Study {pad2(n)} · {experiment.year} ·{" "}
                {labStatusLabels[experiment.status]}
              </p>
              <h1 id="study-title" className="mt-4 text-h2">
                {experiment.title}
              </h1>
              <p className="mt-4 text-lead text-soft">
                {experiment.description}
              </p>
              <p className="mt-5 caption text-soft">
                {experiment.tags.join(", ")}
              </p>
            </div>
            <p className="mt-8">
              <Link href="/lab" className={actionLinkClass}>
                ← Back to the rail
              </Link>
            </p>
          </aside>
        </div>
      </div>
    </Page>
  );
}
