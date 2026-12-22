import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/maquette/components/lab/experiment-stage";
import { posters } from "@/flavors/maquette/components/lab/experiments";
import { Page } from "@/flavors/maquette/components/site/page";
import { TitleBlock } from "@/flavors/maquette/components/site/title-block";
import { Container } from "@/flavors/maquette/components/ui/container";
import { actionLinkClass } from "@/flavors/maquette/components/ui/link-class";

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

/** One test on the bench: the stage, its tags and how to use it. */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const site = await getSiteIdentity();
  const Poster = posters[experiment.slug];
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <TitleBlock
        room="03 · Test massing"
        sheet={`Test ${pad2(n)} of ${pad2(labExperiments.length)}`}
        title={experiment.title}
        lede={experiment.description}
        fields={[
          { label: "Year", value: experiment.year },
          { label: "State", value: labStatusLabels[experiment.status] },
        ]}
      >
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tags">
          {experiment.tags.map((tag) => (
            <li key={tag} className="mq-chip num">
              {tag}
            </li>
          ))}
        </ul>
      </TitleBlock>
      <Container className="mt-12">
        <ExperimentStage
          slug={experiment.slug}
          fallback={<Poster />}
          label={personalize(experiment.label, site)}
          hint={experiment.hint}
          className="aspect-[16/10] sm:aspect-[21/9]"
        />
        <p className="mt-10">
          <Link href="/lab" className={actionLinkClass}>
            ← All tests
          </Link>
        </p>
      </Container>
    </Page>
  );
}
