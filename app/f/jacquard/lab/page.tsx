import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/jacquard/components/lab/experiments";
import { TrialLoom } from "@/flavors/jacquard/components/lab/trial-loom";
import { CardHead } from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";
import { SceneSlot } from "@/flavors/jacquard/components/site/scene-slot";
import { trialWeave } from "@/flavors/jacquard/lib/scene/poses";
import { count } from "@/flavors/jacquard/lib/text";
import { cn } from "@/flavors/jacquard/lib/utils";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Trial pieces, each on its own small loom: the poster is the piece woven
 * so far, the warp left hanging below says how far it got. With only a few
 * trials each loom gets a wide bench of its own, notes beside it; with more
 * they stand side by side. Each experiment runs on its own page; the index
 * shows static posters only.
 */
export default function LabPage() {
  const wide = labExperiments.length < 3;
  return (
    <Page>
      <CardHead
        card={4}
        kicker="Trial pieces"
        title={page.title}
        lede={page.description}
        facts={[`${count(labExperiments.length, "trial")} on the looms`]}
      />
      <div className="mx-auto mt-14 w-full max-w-[90rem] px-gutter">
        <ol
          className={cn(
            "grid gap-x-8 gap-y-16",
            !wide && "sm:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li
                key={experiment.slug}
                data-scene-item={`trial:${experiment.slug}`}
                className={cn(
                  "group relative",
                  wide &&
                    "grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-start"
                )}
              >
                <TrialLoom status={experiment.status}>
                  <div className="aspect-video transition-transform duration-300 ease-out motion:fine:group-hover:scale-[1.015]">
                    <Poster />
                  </div>
                </TrialLoom>
                <div className={cn(!wide && "mt-4", wide && "lg:pt-5")}>
                  <p className="flex items-center justify-between gap-3 label">
                    <span>
                      Trial {pad2(i + 1)} · {experiment.year}
                    </span>
                    <span>{labStatusLabels[experiment.status]}</span>
                  </p>
                  <h2
                    className={cn(
                      "mt-2 transition-colors duration-(--duration-ui) ease-out fine:group-hover:text-madder",
                      wide ? "text-h2" : "text-h3"
                    )}
                  >
                    <Link
                      href={`/lab/${experiment.slug}`}
                      className="after:absolute after:inset-0"
                    >
                      {experiment.title}
                    </Link>
                  </h2>
                  <p className="mt-3 max-w-[52ch] leading-snug text-ink-soft">
                    {experiment.description}
                  </p>
                  {wide ? (
                    <>
                      <p className="mt-5 label">
                        {experiment.tags.join(" / ")}
                      </p>
                      <p className="mt-6 font-medium text-madder">
                        Run the trial →
                      </p>
                    </>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>

        <section
          aria-labelledby="weave-heading"
          className="mt-section grid items-end gap-x-10 gap-y-6 border-t border-rule-strong pt-8 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]"
        >
          <SceneSlot
            route="lab"
            weave={trialWeave(labExperiments)}
            caption="Sparse and uneven: worked out on the loom, not finished."
            className="w-full max-w-[14rem]"
          />
          <div className="max-w-[46ch] pb-10">
            <h2 id="weave-heading" className="text-h3">
              The trial weave
            </h2>
            <p className="mt-3 text-ink-soft">
              One loose pick for every trial. Point at a piece above and its
              floats light in the cloth.
            </p>
          </div>
        </section>
      </div>
    </Page>
  );
}
