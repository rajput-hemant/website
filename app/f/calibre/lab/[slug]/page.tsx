import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/calibre/components/lab/experiment-stage";
import { posters } from "@/flavors/calibre/components/lab/experiments";
import { Page } from "@/flavors/calibre/components/site/page";
import { PageHead } from "@/flavors/calibre/components/site/page-head";
import { Container } from "@/flavors/calibre/components/ui/container";
import { actionLinkClass } from "@/flavors/calibre/components/ui/link-class";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { getSiteIdentity } from "@/lib/data";
import { personalize } from "@/lib/data/identity";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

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

/** One trial on the regulation bench: the stage, its tags and how to use it. */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const site = await getSiteIdentity();
  const Poster = posters[experiment.slug];
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <Container className="pt-10 md:pt-16">
        <PageHead
          hour="VI"
          kicker={`Trial ${pad2(n)}`}
          title={experiment.title}
          lede={experiment.description}
        />
      </Container>
      <Container className="mt-12">
        {/* The trial runs in the case: a bezel band round the stage. */}
        <div className="rounded-[1.75rem] bg-bezel p-2.5 shadow-[inset_0_0_0_1px_var(--color-line-strong),0_24px_50px_-36px_rgb(0_0_0/0.6)] sm:p-3.5">
          <ExperimentStage
            slug={experiment.slug}
            fallback={<Poster />}
            label={personalize(experiment.label, site)}
            hint={experiment.hint}
            className="aspect-[16/10] overflow-hidden rounded-[1.25rem] sm:aspect-[21/9]"
          />
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-line py-4 sm:grid-cols-4">
          <div>
            <dt className="spec">Trial</dt>
            <dd className="mt-1 font-medium tabular-nums">{pad2(n)}</dd>
          </div>
          <div>
            <dt className="spec">Regulated</dt>
            <dd className="mt-1 font-medium tabular-nums">{experiment.year}</dd>
          </div>
          <div>
            <dt className="spec">State</dt>
            <dd className="mt-1 font-medium">
              {labStatusLabels[experiment.status]}
            </dd>
          </div>
          <div>
            <dt className="spec">Bench</dt>
            <dd className="mt-1 font-medium">{experiment.tags.join(" / ")}</dd>
          </div>
        </dl>
        <p className="mt-10">
          <Link href="/lab" className={actionLinkClass}>
            ← All trials
          </Link>
        </p>
      </Container>
    </Page>
  );
}
