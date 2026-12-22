import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentStage } from "@/flavors/press/components/lab/experiment-stage";
import { posters } from "@/flavors/press/components/lab/experiments";
import { PlateFig } from "@/flavors/press/components/print/plate-fig";
import {
  AccentRollerPoster,
  LeverPoster,
} from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { Block as Container } from "@/flavors/press/components/sheet/block";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";
import { VIEW } from "@/flavors/press/lib/scene/views";

import { getLabExperiment, labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { getSiteIdentity } from "@/lib/data";
import { personalize } from "@/lib/data/identity";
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

/** One test sheet: the stage, its tags and how to use it. */
export default async function LabExperimentPage({ params }: Props) {
  const { slug } = await params;
  const experiment = getLabExperiment(slug);
  if (!experiment) notFound();
  const site = await getSiteIdentity();
  const Poster = posters[experiment.slug];
  const n = labExperiments.findIndex((entry) => entry.slug === slug) + 1;

  return (
    <Page>
      <InnerSheet
        route="experiment"
        sheet={4}
        caption="Fig. 2  The press rests while the test runs."
        head={
          <SheetHead
            sheet={4}
            job={`Test ${pad2(n)}`}
            title={experiment.title}
            lede={experiment.description}
            facts={[{ label: "Tags", value: experiment.tags.join(" / ") }]}
          />
        }
      >
        <Container className="mt-8 px-[calc(var(--spacing-gutter)+0.875rem)]">
          <ExperimentStage
            slug={experiment.slug}
            fallback={<Poster />}
            label={personalize(experiment.label, site)}
            hint={experiment.hint}
            className="aspect-[16/10] sm:aspect-[21/9] lg:aspect-[5/2]"
          />
          {/* The test's press: a start lever that throws with the run, a roller inked in the accent. */}
          <PlateFig
            className="mt-8 max-w-xl"
            caption={
              <>Fig. 1 &nbsp;The start lever throws while the test runs</>
            }
          >
            <div className="flex h-20 items-end gap-6">
              <ViewSlot
                id={VIEW.lever}
                className="h-20 w-24"
                poster={<LeverPoster />}
              />
              <ViewSlot
                id={VIEW.accentRoller}
                className="size-12"
                poster={<AccentRollerPoster />}
              />
            </div>
          </PlateFig>
          <p className="mt-10">
            <Link
              href="/lab"
              className="inline-flex min-h-11 items-center font-bold underline decoration-pink decoration-2 underline-offset-[0.3em]"
            >
              ← All test sheets
            </Link>
          </p>
        </Container>
      </InnerSheet>
    </Page>
  );
}
