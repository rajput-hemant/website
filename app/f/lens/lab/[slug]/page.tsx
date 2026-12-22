import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/lens/components/lab/experiment-stage";
import { Page } from "@/flavors/lens/components/site/page";
import { actionLinkClass } from "@/flavors/lens/components/ui/link-class";
import { pad2 } from "@/flavors/lens/lib/optics";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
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

/**
 * One trial in the projector: the stage fills the field stop edge to
 * edge, with the trial's slip of notes along the foot, as a slide label.
 */
export default async function LabExperimentPage({
  params,
}: PageProps<"/f/lens/lab/[slug]">) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <div className="mx-auto max-w-[100rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <div className="field-stop">
          <ExperimentStage
            slug={experiment.slug}
            label={experiment.label}
            hint={experiment.hint}
            className="aspect-[4/5] sm:aspect-[21/9]"
          />
        </div>
        <div className="mt-8 grid gap-x-16 gap-y-6 border-t border-ink pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <div>
            <p className="micro">
              <span className="text-ink">Trial {pad2(n)}</span> ·{" "}
              {experiment.year} · {labStatusLabels[experiment.status]}
            </p>
            <h1 className="mt-4 -ml-[0.04em] text-title">{experiment.title}</h1>
          </div>
          <div className="grid content-end gap-4">
            <p className="text-soft">{experiment.description}</p>
            <p className="micro">{experiment.tags.join(" / ")}</p>
            <p>
              <Link href="/lab" className={actionLinkClass}>
                <span aria-hidden>←</span> Back to the slide box
              </Link>
            </p>
          </div>
        </div>
      </div>
    </Page>
  );
}
