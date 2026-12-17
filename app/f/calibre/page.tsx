import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/flavors/calibre/components/home/hero";
import { JewelCard } from "@/flavors/calibre/components/jewels/jewel-card";
import { StateLegend } from "@/flavors/calibre/components/jewels/state-pip";
import { Page } from "@/flavors/calibre/components/site/page";
import { Container } from "@/flavors/calibre/components/ui/container";
import {
  jewels,
  jewelTags,
  legend,
  serviceRecord,
  spell,
  technicalSheet,
} from "@/flavors/calibre/lib/movement";
import { encodeBoard } from "@/flavors/calibre/lib/scene/poses";

import {
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The catalogue spread, then the jewels set in view: the featured projects. */
export default async function HomePage() {
  const [profile, experience, projects, skills] = await Promise.all([
    getProfile(),
    getExperience(),
    getProjects(),
    getSkills(),
  ]);
  const all = jewels(orderProjectsForCatalog(projects));
  const inView = all.filter((jewel) => jewel.inView);
  const sheet = technicalSheet(projects, skills, experience);

  return (
    <Page>
      <Hero
        profile={profile}
        sheet={sheet}
        record={serviceRecord(experience, new Date())}
        board={encodeBoard({ jewels: all.length, lit: 0 })}
        tags={jewelTags(all)}
      />

      <Container
        as="section"
        id="jewels"
        aria-labelledby="jewels-heading"
        className="mt-section scroll-mt-6"
      >
        <div className="grid items-end gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,38ch)]">
          <div>
            <p className="spec">
              <span className="numeral-italic text-[1.0625rem] normal-case">
                II
              </span>{" "}
              · The jewels
            </p>
            <h2 id="jewels-heading" className="mt-4 text-h2">
              Jewels <em>in view</em>
            </h2>
          </div>
          <p className="text-soft lg:pb-2">
            {capital(spell(all.length))} jewels in the movement, one per
            project. {capital(spell(inView.length))} are set in view here; each
            map shows where it sits among the {spell(all.length)}.
          </p>
        </div>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-y border-line-strong">
          <StateLegend
            statuses={legend(projects)}
            className="flex flex-wrap gap-x-8 gap-y-2 py-4 spec"
          />
          <Link
            href="/projects"
            className="inline-flex min-h-11 items-center spec text-spec-lg text-steel transition-[color] duration-(--duration-ui) fine:hover:text-ink"
          >
            All {all.length} projects{" "}
            <span aria-hidden className="ml-2">
              →
            </span>
          </Link>
        </div>
        {/* Subgrid rows, so every card's map, title, line and facts align across a row. */}
        <ul className="mt-8 grid gap-x-8 gap-y-0 sm:grid-cols-2 xl:grid-cols-4">
          {inView.map((jewel) => (
            <li
              key={jewel.project.id}
              className="row-span-4 grid grid-rows-subgrid pb-14 xl:border-l xl:border-line xl:pl-8 xl:first:border-0 xl:first:pl-0"
            >
              <JewelCard jewel={jewel} className="w-full" />
            </li>
          ))}
        </ul>
      </Container>
    </Page>
  );
}
