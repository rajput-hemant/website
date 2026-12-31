import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/equipoise/components/lab/experiments";
import { Rocker } from "@/flavors/equipoise/components/objects/rocker";
import { Page } from "@/flavors/equipoise/components/site/page";
import { pad2, plural } from "@/flavors/equipoise/lib/collection";
import { silhouette } from "@/flavors/equipoise/lib/mobile/silhouette";
import { readRocker, rocker } from "@/flavors/equipoise/lib/rocker";
import { cssVars } from "@/flavors/equipoise/lib/utils";
import { pinning } from "@/flavors/equipoise/lib/wall";

import { labExperiments, type LabStatus } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

/** A study's paint, as the mobile paints a project: red live, yellow in progress, black archived. */
const PAINT: Record<LabStatus, string> = {
  live: "paint-red",
  "in-progress": "paint-yellow",
  archived: "paint-black",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Studies, hung from the picture rail: each study's still on two cords to
 * a hook on the rail, with its wall label beneath, and beside it on a
 * shelf hung from the same rail its balance toy, and under the first toy
 * what the shelf is. On a wide wall the still hangs on longer cords, so
 * its label ends level with the shelf's. Each study runs on its own page; here they are stills
 * only, and they swing when touched.
 */
export default function LabPage() {
  return (
    <Page>
      <div className="mx-auto max-w-[96rem] px-gutter pt-[clamp(2rem,1.5rem+2.5vw,4.5rem)]">
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="label">Studies · the picture rail</p>
            <h1 className="mt-5 text-title">{page.title}</h1>
          </div>
          <div className="self-end lg:col-span-5 lg:col-start-8">
            <p className="max-w-[40ch] text-lead text-soft">
              {page.description}
            </p>
            <p className="mt-3 caption text-soft">
              {plural(labExperiments.length, "study", "studies")}, each running
              on its own page.
            </p>
          </div>
        </div>
      </div>

      {/*
        The wall is as long as its rail. Each bay is a pair: the study's
        still hung on two cords, and beside it, on a shelf hung from the
        same rail, its balance toy as the counterweight. One study is a
        pair, not a picture lost on an empty wall.
      */}
      <div className="eq-rail-wall mx-auto mt-12 w-full sm:w-fit sm:max-w-[min(96rem,calc(100%-2*var(--spacing-gutter)))] sm:border-x">
        <ul className="eq-rail grid gap-y-20 px-gutter">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            const { tilt } = pinning(`lab:${experiment.slug}`);
            return (
              <li
                key={experiment.slug}
                style={cssVars({ "--tilt": `${tilt * 0.6}deg` })}
                className="eq-rail-item eq-rail-pair"
              >
                {/*
                  The still's bay: from 64rem it runs the pair's height and
                  the still hangs at its foot, on cords as long as that
                  takes, so the pair ends level.
                */}
                <div className="eq-rail-bay">
                  <span aria-hidden className="eq-cords" />
                  <Link
                    href={`/lab/${experiment.slug}`}
                    className="eq-rail-picture group block"
                  >
                    <span className="eq-hung-picture block">
                      <span className="block aspect-video overflow-hidden">
                        <Poster />
                      </span>
                    </span>
                    <span className="mt-5 flex items-center justify-between gap-3">
                      <span className="label figures">
                        Study {pad2(i + 1)} · {experiment.year}
                      </span>
                      <span className="label">
                        {labStatusLabels[experiment.status]}
                      </span>
                    </span>
                    <span className="mt-2 block text-h3 font-semibold underline decoration-transparent underline-offset-[0.2em] fine:group-hover:decoration-red">
                      {experiment.title}
                    </span>
                    <span className="mt-1.5 block text-sm text-soft">
                      {experiment.description}
                    </span>
                  </Link>
                </div>
                <figure className="eq-shelf eq-bench">
                  <span aria-hidden className="eq-cords" />
                  <div className="eq-shelf-board">
                    <Rocker
                      outline={silhouette(experiment.slug).outline}
                      title={experiment.title}
                      tags={experiment.tags}
                      paint={PAINT[experiment.status]}
                      className="mx-auto max-w-[22rem] print:max-w-[26rem]"
                    />
                  </div>
                  <figcaption className="mt-4">
                    <span className="label">
                      Its balance toy · {plural(experiment.tags.length, "tag")}
                    </span>
                    <span className="mt-1.5 block caption text-soft">
                      {readRocker(rocker(experiment.tags))}
                    </span>
                  </figcaption>
                </figure>
                {/*
                  What the shelf is, under the first toy: from 64rem it
                  stands in the toy's column, under its caption.
                */}
                {i === 0 ? (
                  <section
                    aria-labelledby="bench-heading"
                    className="eq-shelf-note"
                  >
                    <h2 id="bench-heading" className="label">
                      The shelf · balanced on a point
                    </h2>
                    <p className="mt-3 max-w-[60ch] text-sm text-soft">
                      Beside each study stands its balance toy: its sheet cut
                      from its slug the way the mobile&apos;s are, painted by
                      its status, and its tags hung as weights where they
                      balance.{" "}
                      <span data-print="hide">
                        <span className="hidden motion:inline">
                          <span className="hidden fine:inline">
                            Press one, or drag it sideways, and it rocks back
                            upright; with it focused, the arrow keys push it.
                          </span>
                          <span className="fine:hidden">
                            Tap one, or drag it sideways, and it rocks back
                            upright.
                          </span>
                        </span>
                        <span className="motion:hidden">
                          It stands still, level.
                        </span>
                      </span>
                    </p>
                  </section>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
