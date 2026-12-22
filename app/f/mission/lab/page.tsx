import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/mission/components/lab/experiments";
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
          { label: "Flown", value: "None" },
        ]}
      />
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
