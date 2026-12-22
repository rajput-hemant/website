import type { Metadata } from "next";
import { LazyMissionClock } from "@/flavors/mission/components/projects/lazy-mission-clock";
import { ManifestTable } from "@/flavors/mission/components/projects/manifest-table";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";
import { SceneSlot } from "@/flavors/mission/components/site/scene-slot";
import {
  byLaunch,
  designations,
  elapsed,
  flightPlan,
  missionState,
} from "@/flavors/mission/lib/flight";
import { boardFor } from "@/flavors/mission/lib/scene/poses";
import { STATE_LINE } from "@/flavors/mission/lib/scene/satellites";

import { sitePage } from "@/content/site";
import { getExperience, getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The flight manifest, read against the clock: every mission as a ruled row
 * in launch order beside Fig. 1, where each flies as a satellite, and the
 * mission clock pinned to the foot. Scrub the clock and the manifest
 * empties back to that date; pointing at a row lights its satellite.
 */
export default async function ProjectsPage() {
  const [projects, experience] = await Promise.all([
    getProjects(),
    getExperience(),
  ]);
  const flight = flightPlan(experience, projects, new Date());
  const order = byLaunch(projects);
  const codes = designations(projects);
  const count = (state: string) =>
    projects.filter((p) => missionState[p.status] === state).length;
  const years = projects.flatMap((p) => (p.year === null ? [] : [p.year]));
  const first = years.length ? Math.min(...years) : null;
  const dated = order.filter((p) => p.year !== null);
  const launches = [...new Set(dated.map((p) => p.year ?? 0))]
    .sort((a, b) => a - b)
    .map((year) => ({
      year,
      codes: dated
        .filter((p) => p.year === year)
        .map((p) => codes.get(p.id) ?? p.slug),
    }));
  const start = first === null ? 0 : first * 12 - flight.t0;
  const missions = dated.map((p) => ({
    year: p.year ?? 0,
    line: STATE_LINE[missionState[p.status]],
  }));
  /** A fact the mission clock restates as of its date (today at rest). */
  const fact = (key: string, n: number) => (
    <span data-clock-fact={key} data-today={n}>
      {n}
    </span>
  );

  return (
    <Page>
      <ManualHead
        section="2.0"
        job="Missions · the flight manifest"
        title={page.title}
        lede="Every project flies as a mission. Scrub the clock at the foot to watch them launch; point at one to find it in orbit."
        facts={[
          { label: "Missions flown", value: fact("flown", dated.length) },
          ...(first !== null ? [{ label: "First launch", value: first }] : []),
          {
            label: "Nominal",
            value: fact("nominal", count("nominal") + count("operational")),
          },
          {
            label: "In flight",
            value: (
              <span className="text-signal">
                {fact("inflight", count("inflight"))}
              </span>
            ),
          },
          { label: "Deorbited", value: fact("deorbited", count("deorbited")) },
        ]}
      />

      <section
        aria-label="Manifest"
        className="mx-auto mt-10 w-full max-w-[90rem] px-gutter"
      >
        <div className="grid gap-x-8 gap-y-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <ManifestTable projects={order} all={projects} />
          </div>
          <div className="max-lg:hidden lg:col-span-5">
            <SceneSlot
              route="projects"
              board={boardFor(flight)}
              missions={missions}
              title="Missions in low orbit"
              caption="One satellite per mission, higher for later launches; red is in flight. Point at one to find its row."
              className="lg:sticky lg:top-6"
              stageClassName="h-[clamp(20rem,calc(100svh-31rem),32rem)]"
            />
          </div>
        </div>

        <div
          role="group"
          aria-label="Mission clock"
          data-print="hide"
          className="clock-bar"
        >
          <p className="clock-static label">
            MET {elapsed(flight.now)} · {projects.length} of {projects.length}{" "}
            in orbit
          </p>
          <LazyMissionClock
            t0={flight.t0}
            start={start}
            planned={flight.now}
            launches={launches}
            total={dated.length}
            board={boardFor(flight)}
            missions={missions}
            flownBy={dated.map((p) => ({
              year: p.year ?? 0,
              state: missionState[p.status],
            }))}
          />
        </div>
      </section>
    </Page>
  );
}
