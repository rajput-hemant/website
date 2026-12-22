import type { Metadata } from "next";
import Link from "next/link";
import { RoomPlate } from "@/flavors/enfilade/components/plates/room-plate";
import { buttonClass } from "@/flavors/enfilade/components/primitives/button";
import { Stage } from "@/flavors/enfilade/components/scene/stage";
import { FloorPlanGrid } from "@/flavors/enfilade/components/site/floor-plan";
import { Page } from "@/flavors/enfilade/components/site/page";
import { exhibits, pad2, roman } from "@/flavors/enfilade/lib/gallery";
import { encodePlan, type Station } from "@/flavors/enfilade/lib/scene/hall";

import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

export const metadata: Metadata = {
  title: "Not on view",
  robots: { index: false },
};

/**
 * The walk's own empty state: one bay past the last work, the plinth
 * standing bare under its light with nothing on it and a blank label on
 * the wall. The plan of the show is pinned beside it to find the way.
 */
export default async function NotFound() {
  const projects = await getProjects();
  const works = exhibits(orderProjectsForCatalog(projects)).map(
    ({ form, material, height }) => ({ form, material, height })
  );
  const station: Station = { kind: "empty", bays: works.length };
  const bay = works.length + 1;
  return (
    <Page>
      <div className="relative isolate lg:min-h-[calc(100svh-4rem)]">
        <div
          data-print="hide"
          className="absolute inset-0 -z-10 hidden lg:block"
        >
          <Stage
            route="notfound"
            plan={encodePlan({ focus: 0, works })}
            poster={
              <RoomPlate
                id="empty-stage"
                station={station}
                works={works}
                width={1600}
                height={1000}
                className="size-full"
              />
            }
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--color-ground)_0%,color-mix(in_srgb,var(--color-ground)_70%,transparent)_30%,transparent_52%)]"
          />
        </div>
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-sunk sm:aspect-[16/10] lg:hidden">
          <RoomPlate
            id="empty-plate"
            tight
            station={station}
            works={works}
            width={900}
            height={1000}
            className="size-full"
          />
        </div>
        <div className="mx-auto flex w-full max-w-[100rem] justify-start px-gutter py-10 lg:min-h-[calc(100svh-4rem)] lg:items-center">
          <div className="grid w-full max-w-[30rem] gap-8">
            <div className="panel grid gap-4 p-6">
              <p className="flex justify-between gap-3 smallcaps">
                <span>No. {pad2(bay)}</span>
                <span>Bay {roman(bay)}</span>
              </p>
              <h1 className="font-display text-[clamp(2.5rem,1.8rem+2.6vw,4.25rem)] leading-[0.98]">
                This plinth is <em>empty</em>
              </h1>
              <p className="border-t border-line pt-4 text-soft">
                Not on view, 404. Nothing hangs at this address: it may have
                gone back into storage, or never been in the show.
              </p>
              <p className="flex flex-wrap gap-3">
                <Link href="/projects" className={buttonClass()}>
                  Walk the rooms
                </Link>
                <Link href="/" className={buttonClass({ variant: "outline" })}>
                  The foyer
                </Link>
              </p>
            </div>
            <nav aria-label="Floor plan" className="panel p-4">
              <p className="smallcaps">Floor plan, every room</p>
              <FloorPlanGrid current={null} className="mt-3" />
            </nav>
          </div>
        </div>
      </div>
    </Page>
  );
}
