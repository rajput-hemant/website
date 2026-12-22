import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/ebru/components/lab/experiment-stage";
import { Page } from "@/flavors/ebru/components/site/page";
import { actionLinkClass } from "@/flavors/ebru/components/ui/link-class";
import { pad2 } from "@/flavors/ebru/lib/collection";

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
      <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
          <header className="lg:sticky lg:top-8">
            <p className="label">
              <Link
                href="/lab"
                className="underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-ink"
              >
                Trials
              </Link>{" "}
              · Trial {pad2(n)} · {experiment.year}
            </p>
            <h1 className="mt-4 text-h2">{experiment.title}</h1>
            <p className="mt-4 text-soft">{experiment.description}</p>
            <p className="mt-5 label">{experiment.tags.join(" / ")}</p>
            <p className="mt-8">
              <Link href="/lab" className={actionLinkClass}>
                ← The trial board
              </Link>
            </p>
          </header>
          <div className="eb-trial-tray eb-trial-live">
            <ExperimentStage
              slug={experiment.slug}
              label={experiment.label}
              hint={experiment.hint}
              className="aspect-[4/3] sm:aspect-[16/10]"
            />
          </div>
        </div>
      </div>
    </Page>
  );
}
