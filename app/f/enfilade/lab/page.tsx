import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/enfilade/components/lab/experiments";
import { LightTable } from "@/flavors/enfilade/components/lab/light-table";
import { Page } from "@/flavors/enfilade/components/site/page";
import { capital, pad2, spell } from "@/flavors/enfilade/lib/gallery";
import { cn } from "@/flavors/enfilade/lib/utils";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Where the salon hang puts each study, largest first; the wall keeps its hooks for the rest. */
const HANG = [
  "lg:col-span-7 lg:row-span-2",
  "lg:col-span-5",
  "lg:col-span-5",
  "lg:col-span-4",
  "lg:col-span-4",
  "lg:col-span-4",
];

/**
 * Gallery III, the project space: studies hung salon style, frame to
 * frame on one wall, each with its label under it. Each study runs on its
 * own page; this wall shows posters only, so nothing here draws a frame.
 * Where the wall has no study yet, the hooks wait in pencil.
 */
export default function LabPage() {
  const empty = Math.max(0, 3 - labExperiments.length);
  return (
    <Page>
      <div className="mx-auto w-full max-w-[100rem] px-gutter pt-[clamp(2.5rem,1.5rem+4vw,6rem)]">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="smallcaps">
              Gallery{" "}
              <span className="numeral-italic text-[1.0625rem] tracking-normal normal-case">
                III
              </span>{" "}
              <span aria-hidden>·</span> The project space
            </p>
            <h1 className="mt-6 -ml-[0.04em] text-display">{page.title}</h1>
          </div>
          <div className="lg:col-span-5">
            <p className="max-w-[38ch] text-lead text-soft">
              {page.description}
            </p>
            <p className="mt-4 smallcaps">
              {capital(spell(labExperiments.length))}{" "}
              {labExperiments.length === 1 ? "study" : "studies"} on the wall
            </p>
          </div>
        </div>
      </div>

      <section
        aria-label="The salon wall"
        className="salon-wall mt-12 py-[clamp(2.5rem,1.5rem+4vw,6rem)]"
      >
        <ul className="mx-auto grid w-full max-w-[100rem] gap-x-8 gap-y-12 px-gutter lg:grid-cols-12">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li
                key={experiment.slug}
                className={cn(HANG[i] ?? "lg:col-span-4")}
              >
                <Link
                  href={`/lab/${experiment.slug}`}
                  className="group grid gap-4 outline-offset-8"
                >
                  <span className="salon-frame block">
                    <span className="block aspect-video overflow-hidden">
                      <Poster />
                    </span>
                  </span>
                  <span className="grid max-w-md gap-1.5">
                    <span className="flex items-center justify-between gap-3 smallcaps">
                      <span>
                        Study {pad2(i + 1)} <span aria-hidden>·</span>{" "}
                        {experiment.year}
                      </span>
                      <span>{labStatusLabels[experiment.status]}</span>
                    </span>
                    <span className="work-title text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] leading-tight underline decoration-transparent underline-offset-[0.2em] transition-colors duration-(--duration-ui) fine:group-hover:decoration-patina">
                      {experiment.title}
                    </span>
                    <span className="text-sm text-soft">
                      {experiment.tags.join(", ")}
                    </span>
                    <span className="text-soft">{experiment.description}</span>
                  </span>
                </Link>
              </li>
            );
          })}
          {Array.from({ length: empty }, (_, i) => (
            <li
              key={`hook-${i}`}
              aria-hidden
              className={cn(
                "salon-hook max-lg:hidden",
                HANG[labExperiments.length + i] ?? "lg:col-span-4"
              )}
            />
          ))}
        </ul>
      </section>

      <LightTable
        studies={labExperiments.map((experiment) => {
          const Poster = posters[experiment.slug];
          return {
            slug: experiment.slug,
            title: experiment.title,
            year: experiment.year,
            tags: experiment.tags,
            status: labStatusLabels[experiment.status],
            label: experiment.label,
            hint: experiment.hint,
            poster: <Poster />,
          };
        })}
      />
    </Page>
  );
}
