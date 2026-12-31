import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/mission/components/lab/experiments";
import { StandRig } from "@/flavors/mission/components/lab/stand-rig";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";
import { Container } from "@/flavors/mission/components/ui/container";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Ground tests: each experiment runs on its own stand; the index shows static posters only. */
export default function LabPage() {
  // A stand per article and always one free for the next; while there are
  // few articles the stands in use are drawn large (`.stands[data-few]`).
  const bays = labExperiments.length + 1;
  const free = bays - labExperiments.length;
  return (
    <Page>
      <ManualHead
        section="4.0"
        job="Ground tests · stand log"
        title={page.title}
        lede={page.description}
        facts={[
          {
            label: "On the stand",
            value: `${labExperiments.length} ${labExperiments.length === 1 ? "test" : "tests"}`,
          },
          { label: "Free stands", value: String(free) },
        ]}
      />
      <Container
        as="section"
        aria-labelledby="stands-heading"
        className="mt-12"
      >
        <figure className="m-0">
          <p className="label text-ink-soft">
            <b className="font-semibold text-ink">Fig. 1</b>&nbsp;
            <span id="stands-heading">The test stands</span>
          </p>
          <ol
            className="stands mt-4"
            data-few={
              labExperiments.length < 3
                ? String(labExperiments.length)
                : undefined
            }
          >
            {Array.from({ length: bays }, (_, i) => {
              const experiment = labExperiments[i];
              const code = `GT-${pad2(i + 1)}`;
              if (!experiment) {
                return (
                  <li key={code} className="stand" data-empty="">
                    <span className="stand-bay" data-rig="">
                      <StandRig empty />
                      <span className="stand-wait">Free</span>
                    </span>
                    <span className="stand-plate">
                      {code}
                      <span className="sr-only">, free</span>
                    </span>
                  </li>
                );
              }
              const Poster = posters[experiment.slug];
              return (
                <li key={code} className="stand">
                  <Link href={`/lab/${experiment.slug}`} className="stand-fire">
                    <span className="stand-bay" data-rig="">
                      <StandRig>
                        <span aria-hidden className="stand-piece">
                          <Poster />
                        </span>
                      </StandRig>
                      <i aria-hidden className="stand-plume" />
                    </span>
                    <span className="stand-plate">
                      {code} · {experiment.title}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <figcaption className="mt-3 label">
            One article per stand, fired on its own page. A new experiment takes
            the next free stand.
          </figcaption>
        </figure>
      </Container>
      <Container className="mt-section">
        <div
          aria-hidden
          className="hidden grid-cols-[5rem_minmax(0,16rem)_minmax(0,1fr)_9rem] gap-x-7 border-b-2 border-ink pb-2 label text-ink-faint md:grid"
        >
          <span>Stand</span>
          <span>Article</span>
          <span>Test</span>
          <span className="text-right">Result</span>
        </div>
        <ol className="stand-log">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug} className="stand-row group">
                <p className="stand-no">
                  <span className="sr-only">Stand </span>GT-{pad2(i + 1)}
                </p>
                <div className="stand-article">
                  <Poster />
                </div>
                <div className="min-w-0">
                  <h2 className="text-h3">
                    <Link
                      href={`/lab/${experiment.slug}`}
                      className="stand-link transition-colors duration-(--duration-ui) ease-out fine:group-hover:text-signal"
                    >
                      {experiment.title}
                    </Link>
                  </h2>
                  <p className="mt-2 max-w-[56ch] text-[0.9375rem] leading-snug text-ink-soft">
                    {experiment.description}
                  </p>
                </div>
                <p className="stand-result">
                  <span>{labStatusLabels[experiment.status]}</span>
                  <span className="text-ink-faint">{experiment.year}</span>
                </p>
              </li>
            );
          })}
        </ol>
      </Container>
    </Page>
  );
}
