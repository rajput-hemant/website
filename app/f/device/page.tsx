import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/device/components/site/page";
import { SpecTable } from "@/flavors/device/components/site/spec-table";
import { Container } from "@/flavors/device/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/device/components/ui/link-class";
import { RichText } from "@/flavors/device/components/ui/rich-text";
import { ControlPanel } from "@/flavors/device/components/unit/control-panel";
import { Legend } from "@/flavors/device/components/unit/legend";
import { ProgramTable } from "@/flavors/device/components/unit/program-table";
import { UnitProvider } from "@/flavors/device/components/unit/unit-provider";
import {
  UnitSlot,
  type Callout,
} from "@/flavors/device/components/unit/unit-slot";
import {
  designation,
  distinctStack,
  pad2,
  programsOf,
  revisions,
  yearsShipping,
} from "@/flavors/device/lib/product";

import {
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({ description: site.description, path: "/" });
}

const CALLOUTS: readonly Callout[] = [
  { anchor: "display", n: 1, dir: "up" },
  { anchor: "dial", n: 2, dir: "up" },
  { anchor: "keys", n: 3, dir: "down" },
  { anchor: "enter", n: 4, dir: "up" },
  { anchor: "faders", n: 5, dir: "down" },
];

/**
 * The product page: the unit and what it is, its controls played from the
 * panel beside it, the key specifications, then the programs it ships with
 * and its latest revisions.
 */
export default async function HomePage() {
  const [site, profile, experience, source] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const projects = orderProjectsForCatalog(source);
  const programs = programsOf(projects);
  const today = new Date();
  const history = revisions(experience, today);
  const current = history.revisions[0];
  const featured = programs.filter((program) => program.featured);
  const model = designation(site.initials);

  return (
    <Page>
      <UnitProvider programs={programs}>
        <Container
          as="section"
          aria-labelledby="name"
          className="pt-6 lg:pt-10"
        >
          <p className="flex items-center justify-between gap-4 border-b border-line-strong pb-3 label">
            <span className="flex items-center gap-3">
              <span className="figure text-ink">00</span>
              <span>Overview</span>
            </span>
            <span className="max-sm:hidden">
              Model {model}
              {current ? `, revision ${current.letter}` : ""}
            </span>
            <span>{profile.location}</span>
          </p>
          <div className="grid gap-x-10 lg:grid-cols-12">
            <div className="pt-8 lg:col-span-5 lg:pt-14">
              <p className="flex items-center gap-2.5 label">
                <span aria-hidden className="led" data-on="" />
                {profile.availability ?? "In service"}
              </p>
              <h1
                id="name"
                className="mt-6 text-display tracking-[-0.055em] narrow"
              >
                {profile.name}
              </h1>
              <p className="mt-6 max-w-[26ch] text-lead font-medium">
                {profile.headline.replace(/\.?$/, ".")}
              </p>
              <RichText
                value={profile.bio}
                className="mt-4 max-w-[46ch] text-soft"
              />
              <p className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2">
                <Link href="/projects" className={actionLinkClass}>
                  <span
                    aria-hidden
                    className="grid size-7 place-items-center rounded-[6px] bg-signal text-on-signal"
                  >
                    <svg viewBox="0 0 12 12" className="size-3 fill-current">
                      <path d="M3.5 1.5v9L10 6z" />
                    </svg>
                  </span>
                  Browse {programs.length} programs
                </Link>
                <Link href="/about" className={quietLinkClass}>
                  Read the datasheet
                </Link>
              </p>
            </div>
            <figure className="m-0 mt-8 lg:col-span-7 lg:mt-4">
              <UnitSlot
                route="home"
                callouts={CALLOUTS}
                className="-mx-gutter w-auto sm:mx-0 sm:w-full"
              />
              <Legend
                label="Parts of the unit"
                className="mt-4 sm:grid-cols-2"
                items={[
                  {
                    n: 1,
                    name: "Display.",
                    note: "The program's number, its signature and where it sits in the range.",
                  },
                  {
                    n: 2,
                    name: "Dial.",
                    note: "Turn it to step through the programs, one detent each.",
                  },
                  {
                    n: 3,
                    name: "Keys.",
                    note: "Back, forward, and four presets for the featured work.",
                  },
                  {
                    n: 4,
                    name: "Open.",
                    note: "Opens the selected program's page.",
                  },
                  {
                    n: 5,
                    name: "Faders.",
                    note: "Year, depth of stack and state, set by the program.",
                  },
                ]}
              />
              <figcaption className="sr-only">
                The unit: a program display, a program dial, six keys, an open
                key and three faders. Every control is on the panel below.
              </figcaption>
            </figure>
          </div>

          <div className="mt-12 grid gap-x-10 gap-y-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <SpecTable
                caption="Key specifications"
                rows={[
                  { label: "Model", value: model },
                  {
                    label: "In service",
                    value: `Since ${history.start.getUTCFullYear()}, ${yearsShipping(experience, today)} years`,
                  },
                  {
                    label: "Programs",
                    value: `${programs.length}, ${featured.length} on presets`,
                  },
                  {
                    label: "Components",
                    value: `${distinctStack(projects)} technologies`,
                  },
                  {
                    label: "Revision",
                    value: current
                      ? `${current.letter}, ${current.role.company}`
                      : "n/a",
                  },
                  { label: "Location", value: profile.location },
                ]}
              />
            </div>
            <ControlPanel className="lg:col-span-7" />
          </div>
        </Container>

        <Container
          as="section"
          aria-labelledby="programs-heading"
          className="mt-section"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-3">
            <h2 id="programs-heading" className="grid gap-2">
              <span className="flex items-center gap-3 label">
                <span className="figure text-ink">01</span> Programs
              </span>
              <span className="text-h2">Featured programs</span>
            </h2>
            <Link href="/projects" className={actionLinkClass}>
              All {pad2(programs.length)} programs
            </Link>
          </div>
          <ProgramTable programs={programs} only={featured} />
        </Container>

        {history.revisions.length > 0 ? (
          <Container
            as="section"
            aria-labelledby="revisions-heading"
            className="mt-section"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-3">
              <h2 id="revisions-heading" className="grid gap-2">
                <span className="flex items-center gap-3 label">
                  <span className="figure text-ink">02</span> Revision history
                </span>
                <span className="text-h2">Latest revisions</span>
              </h2>
              <Link href="/work" className={actionLinkClass}>
                Every revision
              </Link>
            </div>
            <ol className="grid sm:grid-cols-3">
              {history.revisions.slice(0, 3).map((revision) => (
                <li
                  key={revision.role.id}
                  className="grid content-start gap-2 border-b border-line py-6 sm:border-r sm:border-b-0 sm:px-6 sm:first:pl-0 sm:last:border-r-0"
                >
                  <p className="flex items-center gap-2.5 label">
                    <span className="figure text-ink">
                      Rev {revision.letter}
                    </span>
                    {revision.current ? (
                      <span className="flex items-center gap-1.5">
                        <span aria-hidden className="led" data-on="" />
                        Current
                      </span>
                    ) : null}
                  </p>
                  <h3 className="text-h3">{revision.role.company}</h3>
                  <p className="text-soft">{revision.role.title}</p>
                  <p className="label">
                    {formatMonthYear(revision.role.startDate)} to{" "}
                    {revision.role.endDate
                      ? formatMonthYear(revision.role.endDate)
                      : "now"}
                  </p>
                </li>
              ))}
            </ol>
          </Container>
        ) : null}
      </UnitProvider>
    </Page>
  );
}
