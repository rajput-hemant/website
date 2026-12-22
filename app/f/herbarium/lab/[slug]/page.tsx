import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/herbarium/components/lab/experiment-stage";
import { Page } from "@/flavors/herbarium/components/site/page";
import { actionLinkClass } from "@/flavors/herbarium/components/ui/link-class";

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
 * One cutting, its frame opened: the stage fills a glass propagation case
 * the width of the page, and its pot label stands in the soil at its corner
 * (title, what it is, what it was raised with).
 */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.25rem,0.75rem+1.5vw,2.5rem)]">
        <p className="label">
          <Link
            href="/lab"
            className="underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-accent"
          >
            Glasshouse
          </Link>{" "}
          &middot; cutting {String(n).padStart(2, "0")}
        </p>
        <div className="propagation-case mt-4">
          <ExperimentStage
            slug={experiment.slug}
            label={experiment.label}
            hint={experiment.hint}
            className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-[21/9]"
          />
        </div>
        <div className="pot-label pot-label--standing mt-6 sm:ml-[6%]">
          <p className="label">
            {experiment.year} &middot; {labStatusLabels[experiment.status]}
          </p>
          <h1 className="mt-2 text-h2">{experiment.title}</h1>
          <p className="mt-3 text-soft">{experiment.description}</p>
          <p className="mt-4 label">Raised with {experiment.tags.join(", ")}</p>
        </div>
        <p className="mt-10">
          <Link href="/lab" className={actionLinkClass}>
            ← The whole glasshouse
          </Link>
        </p>
      </div>
    </Page>
  );
}
