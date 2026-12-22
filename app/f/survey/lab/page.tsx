import type { Metadata } from "next";
import Link from "next/link";
import { ExperimentPoster } from "@/flavors/survey/components/lab/poster";
import { TrialPit } from "@/flavors/survey/components/lab/trial-pit";
import { StakeLabels } from "@/flavors/survey/components/sheet/band-lettering";
import { GroundBand } from "@/flavors/survey/components/sheet/ground-band";
import { SheetHead } from "@/flavors/survey/components/sheet/sheet-head";
import { Page } from "@/flavors/survey/components/site/page";
import { Container } from "@/flavors/survey/components/ui/container";
import { pitSpec } from "@/flavors/survey/lib/ridge-block";
import { trialPoints } from "@/flavors/survey/lib/scene/poses";
import { getRelief } from "@/flavors/survey/lib/sheet";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: page.title,
    description: page.description,
    path: page.path,
  });
}

/** Field trials: each experiment runs on its own page; the index shows static posters. */
export default async function LabPage() {
  const relief = await getRelief();
  const stakes = new Map(trialPoints(relief).map((t) => [t.slug, t]));
  return (
    <Page>
      <SheetHead
        current="/lab"
        place="Field trials"
        title={page.title}
        lede={page.description}
        facts={[{ label: "Trials", value: String(labExperiments.length) }]}
      />
      {/* The trials beside the lane they are staked out on. */}
      <Container className="mt-6 grid gap-8 sm:mt-8 lg:grid-cols-12 lg:items-start">
        <GroundBand
          relief={relief}
          route="lab"
          caption="The trials, staked out on their lane"
          overlay={<StakeLabels relief={relief} trials={labExperiments} />}
          className="lg:order-last lg:col-span-8"
        />
        <ul className="grid gap-8 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          {labExperiments.map((experiment, i) => {
            const stake = stakes.get(experiment.slug);
            return (
              <li key={experiment.slug}>
                <Link
                  href={`/lab/${experiment.slug}`}
                  data-tilt
                  data-scene-item={`trial:${experiment.slug}`}
                  className="group block"
                >
                  <div className="tilt border border-rule-strong bg-sheet p-3 transition-colors duration-(--duration-ui) fine:hover:border-water">
                    <div className="aspect-video overflow-hidden border border-rule">
                      {stake ? (
                        <TrialPit spec={pitSpec(relief, stake)}>
                          <ExperimentPoster slug={experiment.slug} />
                        </TrialPit>
                      ) : (
                        <ExperimentPoster slug={experiment.slug} />
                      )}
                    </div>
                    <div className="caps flex items-center justify-between gap-3 px-1 pt-4 text-ink-faint">
                      <span>
                        Trial {pad2(i + 1)} · {experiment.year}
                      </span>
                      <span className="text-wood">
                        {labStatusLabels[experiment.status]}
                      </span>
                    </div>
                    <h2 className="spaced px-1 pt-2 text-lg tracking-[0.2em] transition-colors fine:group-hover:text-water">
                      {experiment.title}
                    </h2>
                    <p className="px-1 pt-1.5 pb-2 text-sm text-ink-soft">
                      {experiment.description}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </Page>
  );
}
