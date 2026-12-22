import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/benchlight/components/lab/experiment-stage";
import { ShopHead } from "@/flavors/benchlight/components/shop/shop-head";
import { Page } from "@/flavors/benchlight/components/site/page";
import { Container } from "@/flavors/benchlight/components/ui/container";
import { actionLinkClass } from "@/flavors/benchlight/components/ui/link-class";
import { pad2 } from "@/flavors/benchlight/lib/collection";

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

/** One test piece, taken down off the pegboard and run on the bench. */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <ShopHead
        line={[
          <Link key="back" href="/lab" className="bn-job-back">
            <span aria-hidden>←</span> The pegboard
          </Link>,
          `Test piece ${pad2(n)}`,
          experiment.tags.join(" / "),
        ]}
        title={experiment.title}
        lede={experiment.description}
      />
      <Container className="mt-10">
        <div className="bn-test-bench">
          <ExperimentStage
            slug={experiment.slug}
            label={experiment.label}
            hint={experiment.hint}
            className="aspect-[16/10] sm:aspect-[21/9]"
          />
        </div>
        <p className="mt-10">
          <Link href="/lab" className={actionLinkClass}>
            Back to the pegboard
          </Link>
        </p>
      </Container>
    </Page>
  );
}
