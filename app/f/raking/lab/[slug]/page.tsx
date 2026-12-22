import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/raking/components/lab/experiment-stage";
import { Page } from "@/flavors/raking/components/site/page";
import { actionLinkClass } from "@/flavors/raking/components/ui/link-class";
import { pad2 } from "@/flavors/raking/lib/collection";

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
      <div className="rl-window-room">
        <header className="rl-plaque">
          <p className="label">
            Study {pad2(n)} · {experiment.year}
          </p>
          <h1 className="mt-2 text-h2">{experiment.title}</h1>
        </header>
        <div className="rl-window">
          <ExperimentStage
            slug={experiment.slug}
            label={experiment.label}
            hint={experiment.hint}
            className="aspect-[16/10] sm:aspect-[21/9]"
          />
        </div>
        <div className="rl-window-sill">
          <p className="max-w-[46ch] text-lead text-soft">
            {experiment.description}
          </p>
          <div className="grid content-start gap-3">
            <p className="label">{experiment.tags.join(" / ")}</p>
            <Link href="/lab" className={actionLinkClass}>
              Back to the shelves
            </Link>
          </div>
        </div>
      </div>
    </Page>
  );
}
