import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/kiln/components/lab/experiment-stage";
import { Page } from "@/flavors/kiln/components/site/page";
import { actionLinkClass } from "@/flavors/kiln/components/ui/link-class";
import { pad2 } from "@/flavors/kiln/lib/catalogue";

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
 * One test tile taken down from the board and set under the lamp: the
 * live piece wide, its firing card pinned beside it.
 */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <div className="mx-auto grid w-full max-w-[96rem] gap-x-10 gap-y-6 px-gutter pt-[clamp(1.25rem,0.8rem+1.5vw,2.5rem)] xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="lamp min-w-0 xl:order-1">
          <ExperimentStage
            slug={experiment.slug}
            label={experiment.label}
            hint={experiment.hint}
            className="aspect-[16/10] sm:aspect-[21/9] xl:aspect-[16/9]"
          />
        </div>
        <aside
          aria-labelledby="tile-heading"
          className="tag-card self-start xl:order-2"
        >
          <p className="label">
            Kiln Book <span aria-hidden>·</span> test tile {pad2(n)}
          </p>
          <h1 id="tile-heading" className="mt-3 text-h2">
            {experiment.title}
          </h1>
          <p className="mt-3 text-soft">{experiment.description}</p>
          <dl className="mt-5 grid grid-cols-[5rem_1fr] gap-y-1.5 border-t border-line-strong pt-3 text-sm">
            <dt className="label">Fired</dt>
            <dd>{experiment.year}</dd>
            <dt className="label">State</dt>
            <dd>{labStatusLabels[experiment.status]}</dd>
            <dt className="label">Glazes</dt>
            <dd>{experiment.tags.join(", ")}</dd>
          </dl>
          <p className="mt-6">
            <Link href="/lab" className={actionLinkClass}>
              Back to the board
            </Link>
          </p>
        </aside>
      </div>
    </Page>
  );
}
