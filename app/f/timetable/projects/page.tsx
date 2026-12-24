import type { Metadata } from "next";
import {
  DepartureBoard,
  DepartureLegend,
} from "@/flavors/timetable/components/projects/departure-board";
import { NetworkExplorer } from "@/flavors/timetable/components/projects/network-explorer";
import {
  LineKey,
  mapFocusX,
  mapSize,
  ProjectMap,
  StationCard,
} from "@/flavors/timetable/components/projects/project-map";
import { Canopy } from "@/flavors/timetable/components/site/furniture";
import { Page } from "@/flavors/timetable/components/site/page";
import { Container } from "@/flavors/timetable/components/ui";
import {
  RowFilter,
  type RowFilterOption,
} from "@/flavors/timetable/components/ui/row-filter";
import { buildProjectNetwork } from "@/flavors/timetable/lib/project-network";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { stackSlug } from "@/lib/data/stack-slug";
import { pageMetadata } from "@/lib/metadata";
import { DirectionalTransition } from "@/components/semantic/showcase/view-transition";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

export default async function ProjectsPage() {
  const projects = await getProjects();
  const byYear = orderProjectsForCatalog(projects);
  const network = buildProjectNetwork(byYear);
  const { width, height } = mapSize(network);
  const platforms = new Map<string, RowFilterOption>();
  for (const project of projects) {
    const label = project.stack[0] ?? "Web";
    const slug = stackSlug(label);
    const entry = platforms.get(slug) ?? { slug, label, count: 0 };
    entry.count++;
    platforms.set(slug, entry);
  }
  const options = [...platforms.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label)
  );
  const interchanges = network.stations.filter((s) => s.interchange).length;
  const bySlug = new Map(byYear.map((p) => [p.slug, p]));

  return (
    <Page>
      <DirectionalTransition forward="tt-forward" back="tt-back">
        <Canopy
          platform="1"
          kicker="The network"
          title={page.title}
          lede={page.description}
          meta={[
            { label: "Stations", value: String(projects.length) },
            { label: "Lines", value: String(network.lines.length) },
            { label: "Interchanges", value: String(interchanges) },
          ]}
          scene="projects"
          board={`${projects.length} stations|${network.lines.length} lines`}
        />
        <Container className="mt-14">
          <NetworkExplorer
            width={width}
            focusX={mapFocusX(network)}
            legend={<LineKey network={network} />}
            height={height}
            idle={
              <div className="grid h-full content-start gap-2 rounded-lg border-[1.5px] border-dashed border-rule p-5">
                <p className="font-mono text-mono-xs font-semibold tracking-[0.1em] text-ink-soft uppercase">
                  Station information
                </p>
                <p className="text-sm leading-snug text-ink-soft">
                  <span className="pointer-coarse:hidden">
                    Point at a station, or tab to one,
                  </span>
                  <span className="hidden pointer-coarse:inline">
                    Tap a station
                  </span>{" "}
                  to see where it goes and where to change.
                </p>
              </div>
            }
            cards={network.stations.flatMap((station) => {
              const project = bySlug.get(station.slug);
              return project
                ? [
                    {
                      slug: station.slug,
                      card: (
                        <StationCard
                          project={project}
                          station={station}
                          network={network}
                        />
                      ),
                    },
                  ]
                : [];
            })}
            board={
              <>
                <RowFilter
                  boardId="board"
                  filterKey="platform"
                  label="Filter departures by platform"
                  allLabel="All platforms"
                  options={options}
                />
                <DepartureBoard
                  id="board"
                  className="mt-6"
                  title="All departures, by year started"
                  projects={byYear}
                  total={projects.length}
                />
                <DepartureLegend signal className="mt-5" />
              </>
            }
          >
            <ProjectMap network={network} projects={byYear} />
          </NetworkExplorer>
        </Container>
      </DirectionalTransition>
    </Page>
  );
}
