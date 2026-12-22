import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/fiducial/components/lab/experiment-stage";
import { FrameTitle } from "@/flavors/fiducial/components/site/frame-title";
import { Page } from "@/flavors/fiducial/components/site/page";
import { Container } from "@/flavors/fiducial/components/ui/container";
import { actionLinkClass } from "@/flavors/fiducial/components/ui/link-class";
import { pad2 } from "@/flavors/fiducial/lib/collection";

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
      <FrameTitle
        path="/lab"
        part={`Test exposure ${pad2(n)}`}
        title={experiment.title}
        lede={
          <>
            <p>{experiment.description}</p>
            <p className="mt-4 label">{experiment.tags.join(" / ")}</p>
          </>
        }
      />
      <Container className="mt-10">
        <ExperimentStage
          slug={experiment.slug}
          label={experiment.label}
          hint={experiment.hint}
          className="aspect-[16/10] sm:aspect-[21/9]"
        />
        <p className="mt-10">
          <Link href="/lab" className={actionLinkClass}>
            ← The contact sheet
          </Link>
        </p>
      </Container>
    </Page>
  );
}
