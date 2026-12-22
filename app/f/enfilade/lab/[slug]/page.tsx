import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/enfilade/components/lab/experiment-stage";
import { actionLinkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { Page } from "@/flavors/enfilade/components/site/page";
import { pad2 } from "@/flavors/enfilade/lib/gallery";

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
 * One study, installed: the piece set deep in a wall box, its label on
 * the wall beside it, and the sign every interactive in a gallery carries,
 * please touch, with how.
 */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <div className="mx-auto w-full max-w-[100rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <nav aria-label="Project space" className="smallcaps">
          <Link href="/lab" className="fine:hover:text-ink">
            Gallery III, the project space
          </Link>{" "}
          <span aria-hidden>/</span> Study {pad2(n)}
        </nav>
      </div>
      <div className="mx-auto mt-8 grid w-full max-w-[100rem] gap-x-12 gap-y-10 px-gutter lg:grid-cols-12 lg:items-end">
        <div className="wall-box lg:col-span-8">
          <ExperimentStage
            slug={experiment.slug}
            label={experiment.label}
            className="aspect-[4/3] sm:aspect-[16/10]"
          />
        </div>
        <aside
          aria-labelledby="study-heading"
          className="grid content-end gap-8 lg:col-span-4"
        >
          <div className="panel grid gap-4 p-6">
            <p className="flex justify-between gap-3 smallcaps">
              <span>Study {pad2(n)}</span>
              <span>{labStatusLabels[experiment.status]}</span>
            </p>
            <h1
              id="study-heading"
              className="work-title text-[clamp(2.5rem,1.8rem+2.4vw,4rem)] leading-[0.98]"
            >
              {experiment.title}
            </h1>
            <p className="text-sm text-soft">
              {experiment.year} <span aria-hidden>·</span>{" "}
              <span className="sr-only">Medium: </span>
              {experiment.tags.join(", ")}
            </p>
            <p className="border-t border-line pt-4 leading-relaxed">
              {experiment.description}
            </p>
          </div>
          <div className="please-touch grid gap-2 p-5">
            <p className="smallcaps text-ink!">Please touch</p>
            <p className="text-sm leading-snug">{experiment.hint}</p>
          </div>
          <p>
            <Link href="/lab" className={actionLinkClass}>
              ← Back to the salon wall
            </Link>
          </p>
        </aside>
      </div>
    </Page>
  );
}
