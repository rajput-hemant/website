import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/equipoise/components/lab/experiments";
import { Page } from "@/flavors/equipoise/components/site/page";
import { pad2, plural } from "@/flavors/equipoise/lib/collection";
import { cssVars } from "@/flavors/equipoise/lib/utils";
import { pinning } from "@/flavors/equipoise/lib/wall";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Studies, hung from the picture rail: each study's still on two cords to
 * a hook on the rail, with its wall label beneath. Each runs on its own
 * page; here they are stills only, and they swing when touched.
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
        The wall is as long as its rail: as many bays as there are studies
        (up to three a row), so one study is not lost on an empty wall.
      */}
      <div
        className="eq-rail-wall mx-auto mt-12 w-full sm:w-fit sm:max-w-[min(96rem,calc(100%-2*var(--spacing-gutter)))] sm:border-x"
        style={cssVars({
          "--bays": String(Math.max(1, Math.min(3, labExperiments.length))),
          "--bays-sm": String(Math.max(1, Math.min(2, labExperiments.length))),
        })}
      >
        <ul className="eq-rail grid gap-x-10 gap-y-16 px-gutter sm:grid-cols-[repeat(var(--bays-sm),minmax(0,32rem))] lg:grid-cols-[repeat(var(--bays),minmax(0,32rem))]">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            const { tilt } = pinning(`lab:${experiment.slug}`);
            return (
              <li
                key={experiment.slug}
                style={cssVars({ "--tilt": `${tilt * 0.6}deg` })}
                className="eq-rail-item"
              >
                <Link href={`/lab/${experiment.slug}`} className="group block">
                  <span aria-hidden className="eq-cords" />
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
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
