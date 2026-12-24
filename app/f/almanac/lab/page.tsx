import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/almanac/components/lab/experiments";
import { Spectroscope } from "@/flavors/almanac/components/lab/spectroscope";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import { capital, pad2, spell } from "@/flavors/almanac/lib/almanac";
import { linesFor } from "@/flavors/almanac/lib/spectrum";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Instruments on trial, set as the observatory's register: one entry per
 * experiment with its plate (a static poster), its number, year, state and
 * mounting. Each instrument runs only on its own page.
 */
export default function LabPage() {
  const lines = linesFor(labExperiments);
  const instruments = labExperiments.map((e, i) => ({
    n: i + 1,
    slug: e.slug,
    title: e.title,
    year: e.year,
  }));
  return (
    <Page>
      <div className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
        <RunningHead
          href="/lab"
          folio={`${capital(spell(labExperiments.length))} on the register`}
        />
        <div className="mt-6 grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:items-end">
          <h1 className="text-display lg:col-span-7">
            Instruments <em>on trial</em>
          </h1>
          <p className="max-w-[40ch] italic-serif text-lead text-soft lg:col-span-5 lg:pb-2">
            {page.description}
          </p>
        </div>

        {lines.length > 0 ? (
          <section aria-labelledby="spectrum-heading" className="mt-12">
            <h2 id="spectrum-heading" className="rule-double caps">
              The spectrum of the register
            </h2>
            <Spectroscope
              lines={lines}
              instruments={instruments}
              className="mt-5"
            />
          </section>
        ) : null}

        <section
          aria-labelledby="register-heading"
          className="print-keep mt-12"
        >
          <h2 id="register-heading" className="rule-double caps">
            The register of instruments
          </h2>
          <ol className="mt-2">
            {labExperiments.map((experiment, i) => {
              const Poster = posters[experiment.slug];
              return (
                <li
                  key={experiment.slug}
                  className="group relative grid gap-x-10 gap-y-5 border-b border-line py-8 lg:grid-cols-12"
                >
                  <div aria-hidden className="lg:col-span-7">
                    <div className="border border-ink p-[5px]">
                      <div className="aspect-[16/9] overflow-hidden outline-accent transition-[outline-width] duration-(--duration-ui) fine:group-hover:outline-2">
                        <Poster />
                      </div>
                    </div>
                  </div>
                  <div className="min-w-0 lg:col-span-5">
                    <p className="caps">
                      Instrument {pad2(i + 1)} <span aria-hidden>·</span>{" "}
                      {labStatusLabels[experiment.status]}
                    </p>
                    <h3 className="mt-2 text-h2">
                      <Link
                        href={`/lab/${experiment.slug}`}
                        className="underline decoration-transparent underline-offset-[0.15em] transition-[text-decoration-color] duration-(--duration-ui) after:absolute after:inset-0 fine:group-hover:decoration-accent"
                      >
                        {experiment.title}
                      </Link>
                    </h3>
                    <p className="mt-3 text-lead text-soft">
                      {experiment.description}
                    </p>
                    <dl className="mt-6 grid grid-cols-[8rem_minmax(0,1fr)] border-t border-ink figures">
                      <dt className="border-b border-line py-1.5 caps">Year</dt>
                      <dd className="border-b border-line py-1.5">
                        {experiment.year}
                      </dd>
                      <dt className="border-b border-line py-1.5 caps">
                        Mounting
                      </dt>
                      <dd className="border-b border-line py-1.5 mono text-soft">
                        {experiment.tags.join(" / ")}
                      </dd>
                      <dt className="border-b border-line py-1.5 caps">
                        Operation
                      </dt>
                      <dd className="border-b border-line py-1.5 text-soft">
                        {experiment.hint}
                      </dd>
                    </dl>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </Page>
  );
}
