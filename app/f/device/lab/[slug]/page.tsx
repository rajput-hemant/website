import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/device/components/lab/experiment-stage";
import { Page } from "@/flavors/device/components/site/page";
import { pad2 } from "@/flavors/device/lib/product";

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
 * One prototype in its test jig: the stage held in a bezel, and beside it
 * the board's tag, its year and its tags as test points.
 */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  const status = labStatusLabels[experiment.status];

  return (
    <Page>
      <div className="mx-auto max-w-[96rem] px-gutter pt-6 pb-section lg:pt-8">
        <p className="flex items-center justify-between border-b border-line-strong label">
          <Link
            href="/lab"
            className="inline-flex min-h-11 items-center gap-2 fine:hover:text-ink"
          >
            <span aria-hidden>←</span> Every prototype
          </Link>
          <span className="figure">
            EVT-{pad2(n)} / {pad2(labExperiments.length)}
          </span>
        </p>
        <div className="mt-8 grid gap-x-8 gap-y-8 lg:grid-cols-12">
          <header className="lg:col-span-3">
            <p className="flex items-center gap-2 label">
              <span
                aria-hidden
                className="led"
                data-on={experiment.status === "live" ? "" : undefined}
              />
              Prototype, {status}
            </p>
            <h1 className="mt-4 text-title leading-[0.95] tracking-[-0.04em] narrow">
              {experiment.title}
            </h1>
            <p className="mt-4 text-soft">{experiment.description}</p>
            <dl className="mt-8 grid border-t border-line-strong font-mono text-[0.8125rem]">
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] border-b border-line py-2.5">
                <dt className="text-faint uppercase">Board</dt>
                <dd>EVT-{pad2(n)}</dd>
              </div>
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] border-b border-line py-2.5">
                <dt className="text-faint uppercase">Year</dt>
                <dd>{experiment.year}</dd>
              </div>
              {experiment.tags.map((tag, i) => (
                <div
                  key={tag}
                  className="grid grid-cols-[6rem_minmax(0,1fr)] border-b border-line py-2.5"
                >
                  <dt className="text-faint uppercase">TP{i + 1}</dt>
                  <dd>{tag}</dd>
                </div>
              ))}
            </dl>
          </header>
          <div className="lg:col-span-9">
            <div className="jig rounded-[18px] p-3 sm:p-4">
              <ExperimentStage
                slug={experiment.slug}
                label={experiment.label}
                hint={experiment.hint}
                hintClassName="px-1 pb-1 text-dot/75"
                className="aspect-[4/5] sm:aspect-[16/10] xl:aspect-[2/1]"
              />
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
