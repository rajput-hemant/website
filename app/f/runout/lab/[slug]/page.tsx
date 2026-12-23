import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/runout/components/lab/experiment-stage";
import { Page } from "@/flavors/runout/components/site/page";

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
}: PageProps<"/f/runout/lab/[slug]">): Promise<Metadata> {
  const experiment = getLabExperiment((await params).slug);
  if (!experiment) return {};
  return pageMetadata({
    title: `${experiment.title} · ${listPage.title}`,
    description: experiment.description,
    path: `/lab/${experiment.slug}`,
  });
}

const take = (i: number) => `Take ${String(i + 1).padStart(2, "0")}`;

/**
 * One outtake, in the booth: the take runs behind the control-room glass,
 * and the take sheet (number, year, status, tags, how to play it) is
 * clipped beside it.
 */
export default async function LabExperimentPage({
  params,
}: PageProps<"/f/runout/lab/[slug]">) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const i = labExperiments.findIndex((entry) => entry.slug === slug);
  const prev = labExperiments[i - 1];
  const next = labExperiments[i + 1];

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <div className="booth">
          <div className="booth-glass">
            <p aria-hidden className="booth-plate mono">
              <span>Studio A</span>
              <span>{take(i)}</span>
            </p>
            <ExperimentStage
              slug={experiment.slug}
              label={experiment.label}
              hint={experiment.hint}
              className="aspect-[16/10]"
            />
          </div>
          <div className="take-sheet">
            <p className="mono">
              <Link href="/lab" className="text-accent">
                Outtakes
              </Link>{" "}
              / {take(i)}
            </p>
            <h1 id="take-title" className="mt-4 text-title">
              {experiment.title}
            </h1>
            <p className="mt-4 text-lead text-soft">{experiment.description}</p>
            <dl className="take-facts">
              <div>
                <dt className="mono">Take</dt>
                <dd>{String(i + 1).padStart(2, "0")}</dd>
              </div>
              <div>
                <dt className="mono">Cut</dt>
                <dd>{experiment.year}</dd>
              </div>
              <div>
                <dt className="mono">Status</dt>
                <dd>{labStatusLabels[experiment.status]}</dd>
              </div>
              <div>
                <dt className="mono">On the desk</dt>
                <dd>{experiment.tags.join(", ")}</dd>
              </div>
            </dl>
            <p className="mt-6 text-sm text-soft">{experiment.hint}</p>
          </div>
        </div>

        <nav aria-label="Other takes" className="takes-nav">
          {prev ? (
            <Link href={`/lab/${prev.slug}`} className="mono">
              <span aria-hidden>←</span> {take(i - 1)}, {prev.title}
            </Link>
          ) : (
            <span />
          )}
          <Link href="/lab" className="mono text-accent">
            Every outtake
          </Link>
          {next ? (
            <Link href={`/lab/${next.slug}`} className="mono">
              {take(i + 1)}, {next.title}
              <span aria-hidden> →</span>
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </div>
    </Page>
  );
}
