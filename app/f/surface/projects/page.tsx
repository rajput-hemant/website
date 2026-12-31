import type { Metadata } from "next";
import { PresetLamp } from "@/flavors/surface/components/instruments/preset-lamp";
import { Knob } from "@/flavors/surface/components/knob/knob";
import { KnobReadout } from "@/flavors/surface/components/knob/knob-readout";
import {
  Console,
  METER,
  yearSpan,
} from "@/flavors/surface/components/projects/console";
import { ConsoleMaster } from "@/flavors/surface/components/projects/console-master";
import { LampKey } from "@/flavors/surface/components/projects/lamp-key";
import { Page } from "@/flavors/surface/components/site/page";
import { Legend, LegendRow } from "@/flavors/surface/components/ui/primitives";
import { pad2 } from "@/flavors/surface/components/ui/seg";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { projectStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The strips are the shared ProjectList; the knob and the lamp find them by `data-index`. */
const STRIPS = { attr: "data-index", within: "[data-project-list]" };

/**
 * The console: every project as a channel strip, side by side, with the
 * master section beside them (the preset display, the selector knob, the
 * group mutes and the Since fader). Hover, focus or turn the knob to audition
 * a strip on the display; click it (Solo) to open the project.
 */
export default async function ProjectsPage() {
  const projects = await getProjects();
  const span = yearSpan(projects);
  const items = projects.map((project) => ({
    label: project.name,
    href: `/projects/${project.slug}`,
  }));

  return (
    <Page className="px-4 md:px-6 lg:px-12">
      <header className="grid gap-x-10 gap-y-3 pt-6 pb-5 md:pt-6 lg:grid-cols-[minmax(22rem,1fr)_minmax(0,auto)] lg:items-end">
        <div className="seam-b flex flex-wrap justify-between gap-x-4 gap-y-1.5 pb-3 lg:col-span-2">
          <Legend>
            <LegendRow parts={["Channel 01", "Console"]} />
          </Legend>
          <Legend>
            {pad2(projects.length)} channels &nbsp;·&nbsp; {span.from} to{" "}
            {span.to}
          </Legend>
        </div>
        <div>
          <h1 className="-ml-[0.03em] text-h2 tracking-[-0.018em]">
            {page.title}
          </h1>
          <p className="mt-3 max-w-[58ch] text-ink-2">{page.description}</p>
        </div>
        <LampKey
          span={span}
          meter={METER}
          className="max-sm:hidden lg:justify-end"
        />
        {/* On a phone the key is a fold, so the console starts higher. */}
        <details className="group sm:hidden">
          <summary className="legend flex min-h-8 w-fit min-w-11 cursor-pointer list-none items-center gap-1.5 pr-3 [&::-webkit-details-marker]:hidden">
            Key
            <span aria-hidden className="text-[1rem] leading-none">
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">−</span>
            </span>
          </summary>
          <LampKey span={span} meter={METER} className="mt-3" />
        </details>
      </header>

      <ConsoleMaster
        presets={projects.map((project) => ({
          slug: project.slug,
          name: project.name,
          tagline: project.tagline,
          year: project.year ?? null,
          status: project.status,
          statusLabel: projectStatusLabels[project.status],
          stack: project.stack,
        }))}
        from={span.from}
        to={span.to}
        knob={
          <aside
            aria-label="Preset selector"
            data-print="hide"
            className="mod grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-4 p-4"
          >
            <Knob
              items={items}
              label="Preset selector"
              mode="item"
              layout={STRIPS}
              axis="inline"
              className="w-full"
            />
            <KnobReadout
              items={items}
              unit="Preset"
              compact
              className="min-w-0"
            />
          </aside>
        }
      >
        <section aria-labelledby="strips-title" className="min-w-0">
          <h2 id="strips-title" className="sr-only">
            Channel strips
          </h2>
          <Console projects={projects} />
        </section>
      </ConsoleMaster>
      <PresetLamp attr={STRIPS.attr} within={STRIPS.within} />
    </Page>
  );
}
