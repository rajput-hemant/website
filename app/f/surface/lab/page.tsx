import type { Metadata } from "next";
import { StudyToggles } from "@/flavors/surface/components/instruments/study-toggles";
import {
  BlankPanel,
  RackUnit,
} from "@/flavors/surface/components/lab/rack-unit";
import {
  ChannelHead,
  KnobModule,
} from "@/flavors/surface/components/site/channel-page";
import { Page } from "@/flavors/surface/components/site/page";
import { Legend } from "@/flavors/surface/components/ui/primitives";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

/** The rack is drawn at least this many units tall; blank panels fill the rest. */
const RACK_UNITS = 4;

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: page.title,
    description: page.description,
    path: page.path,
  });
}

/**
 * The lab as an effects rack: every study is a unit bolted into the rack,
 * engaged to open it. Beside it, the bypass bank (one lever per study, up
 * while it is live) and the study knob. Posters are the experiments' own
 * static fallbacks, so the index never loads three.js for a preview.
 */
export default function LabPage() {
  const count = labExperiments.length;
  const blanks = Math.max(0, RACK_UNITS - count * 2);
  return (
    <Page className="px-4 md:px-6 lg:px-12">
      <ChannelHead
        ch="03"
        name="Effects rack"
        aside={`${count} ${count === 1 ? "study" : "studies"}`}
        title={page.title}
        lede={page.description}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
        <section aria-labelledby="rack-title" className="min-w-0">
          <h2 id="rack-title" className="sr-only">
            Studies
          </h2>
          <ul className="rack">
            {labExperiments.map((experiment, i) => (
              <li key={experiment.slug}>
                <RackUnit experiment={experiment} number={i + 1} detent={i} />
              </li>
            ))}
          </ul>
          {blanks > 0 && (
            <div aria-hidden className="rack rack-tail">
              {Array.from({ length: blanks }, (_, i) => (
                <BlankPanel key={i} />
              ))}
            </div>
          )}
        </section>
        <aside
          aria-label="Rack control"
          data-print="hide"
          className="grid gap-4 lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]"
        >
          <div className="mod grid justify-items-center gap-3 p-4">
            <Legend className="text-[0.6875rem]">Bypass bank</Legend>
            <StudyToggles studies={labExperiments} />
            <Legend className="text-center text-[0.6875rem] text-ink-2">
              Up: live or in progress. Flick one to select its study.
            </Legend>
          </div>
          <KnobModule
            items={labExperiments.map((experiment) => ({
              label: experiment.title,
              href: `/lab/${experiment.slug}`,
            }))}
            unit="Study"
            label="Study selector"
          />
        </aside>
      </div>
    </Page>
  );
}
