import type { Metadata } from "next";
import Link from "next/link";
import { RoomPlate } from "@/flavors/enfilade/components/plates/room-plate";
import { Container } from "@/flavors/enfilade/components/primitives/container";
import { Stage } from "@/flavors/enfilade/components/scene/stage";
import { Page } from "@/flavors/enfilade/components/site/page";
import { pages } from "@/flavors/enfilade/content";
import { exhibits } from "@/flavors/enfilade/lib/gallery";
import { encodePlan, type Station } from "@/flavors/enfilade/lib/scene/hall";

import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

export const metadata: Metadata = {
  title: "Not on view",
  robots: { index: false },
};

/** A 404 as the bay past the last work: an empty plinth, and every room listed. */
export default async function NotFound() {
  const projects = await getProjects();
  const works = exhibits(orderProjectsForCatalog(projects)).map(
    ({ form, material, height }) => ({ form, material, height })
  );
  const station: Station = { kind: "empty", bays: works.length };
  return (
    <Page>
      <Container className="grid gap-x-14 gap-y-10 pt-[clamp(2rem,1rem+4vw,5rem)] lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <p className="smallcaps">Not on view · 404</p>
          <h1 className="mt-6 text-display">
            This plinth is <em>empty</em>
          </h1>
          <p className="mt-6 max-w-[40ch] text-lead text-soft">
            Nothing hangs at this address. It may have gone back into storage,
            or never been in the show. Every room is listed below.
          </p>
          <nav aria-label="Rooms" className="mt-10">
            <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-8">
              {pages.map((entry) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className="flex min-h-12 items-center gap-3 border-b border-line text-lead transition-colors duration-(--duration-ui) fine:hover:text-patina"
                  >
                    <span aria-hidden className="w-8 numeral-italic text-faint">
                      {entry.gallery ?? "·"}
                    </span>
                    {entry.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/5] overflow-hidden max-lg:bg-sunk sm:aspect-[16/11]">
            <div className="absolute inset-0 lg:hidden">
              <RoomPlate
                id="empty-mobile"
                tight
                station={station}
                works={works}
                width={900}
                height={1000}
                className="size-full"
              />
            </div>
            <div data-print="hide" className="absolute inset-0 max-lg:hidden">
              <Stage
                route="notfound"
                plan={encodePlan({ focus: 0, works })}
                poster={
                  <RoomPlate
                    id="empty-stage"
                    station={station}
                    works={works}
                    width={1600}
                    height={1100}
                    className="size-full"
                  />
                }
              />
            </div>
          </div>
        </div>
      </Container>
    </Page>
  );
}
