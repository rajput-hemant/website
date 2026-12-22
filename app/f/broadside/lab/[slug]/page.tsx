import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/broadside/components/lab/experiment-stage";
import { Page } from "@/flavors/broadside/components/site/page";
import { SheetHead } from "@/flavors/broadside/components/site/sheet-head";
import { Container } from "@/flavors/broadside/components/ui/container";
import { actionLinkClass } from "@/flavors/broadside/components/ui/link-class";
import { pad2 } from "@/flavors/broadside/lib/plates";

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

/** One specimen pulled as a live proof: the stage inside registration marks, its tags and how to use it. */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <Container>
        <SheetHead
          folio={
            <>
              Sheet 03 · Specimen {pad2(n)} · {experiment.year}
            </>
          }
          title={experiment.title}
          lede={experiment.description}
          facts={experiment.tags}
        />
        <div className="proof-frame mt-10">
          <ExperimentStage
            slug={experiment.slug}
            label={experiment.label}
            hint={experiment.hint}
            className="aspect-[16/10] sm:aspect-[21/9]"
          />
        </div>
        <p className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-3">
          <Link href="/lab" className={actionLinkClass}>
            ← Every specimen
          </Link>
          <span className="meta">Proof pulled live in your browser</span>
        </p>
      </Container>
    </Page>
  );
}
