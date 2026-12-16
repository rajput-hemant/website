import type { Metadata } from "next";
import Link from "next/link";
import {
  StationPlates,
  WalkPlate,
} from "@/flavors/enfilade/components/home/station-plates";
import { Walkthrough } from "@/flavors/enfilade/components/home/walkthrough";
import { buttonClass } from "@/flavors/enfilade/components/primitives/button";
import { Container } from "@/flavors/enfilade/components/primitives/container";
import { linkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { Stage } from "@/flavors/enfilade/components/scene/stage";
import { Page } from "@/flavors/enfilade/components/site/page";
import { Chronology } from "@/flavors/enfilade/components/works/chronology";
import {
  Collection,
  WallLabel,
} from "@/flavors/enfilade/components/works/wall-label";
import {
  capital,
  catalogueNumber,
  exhibits,
  practiceSince,
  spanLabel,
  spell,
  yearSpan,
} from "@/flavors/enfilade/lib/gallery";
import { encodePlan, type Station } from "@/flavors/enfilade/lib/scene/hall";
import { cn } from "@/flavors/enfilade/lib/utils";

import {
  getExperience,
  getNow,
  getProfile,
  getProjects,
  getSiteIdentity,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

/**
 * The entrance, then the walk: the wall text and the chronology, then each
 * selected work under its own spotlight, one station a screen, and the exit
 * looking back down the rooms. On wide screens the rooms are one stage
 * behind the labels; on phones every station brings its own drawn room.
 */
export default async function HomePage() {
  const [profile, experience, projects, now] = await Promise.all([
    getProfile(),
    getExperience(),
    getProjects(),
    getNow(),
  ]);
  const all = exhibits(orderProjectsForCatalog(projects));
  const selected = all.filter((exhibit) => exhibit.project.featured);
  const rest = all.filter((exhibit) => !exhibit.project.featured);
  const works = all.map(({ form, material, height }) => ({
    form,
    material,
    height,
  }));
  const plan = encodePlan({ focus: 0, works });
  const since = practiceSince(experience);
  const span = yearSpan(projects);
  const bays = works.length;

  const stations: { key: string; station: Station }[] = [
    { key: "entrance", station: { kind: "entrance" } },
    ...selected.map((exhibit) => ({
      key: String(exhibit.n),
      station: {
        kind: "work",
        n: exhibit.n,
        side: exhibit.side,
      } satisfies Station,
    })),
    { key: "exit", station: { kind: "exit", bays } },
  ];
  const labels: ReadonlyArray<readonly [string, string]> = [
    ["entrance", "Entrance"],
    ...selected.map(
      (exhibit) =>
        [
          String(exhibit.n),
          `${catalogueNumber(exhibit.n)} ${exhibit.project.name}`,
        ] satisfies readonly [string, string]
    ),
    ["exit", "Looking back"],
  ];

  return (
    <Page>
      <Walkthrough labels={labels}>
        <div
          data-print="hide"
          className="sticky top-0 -mb-[100svh] hidden h-svh lg:block"
        >
          <Stage
            route="home"
            plan={plan}
            poster={<StationPlates stations={stations} works={works} />}
          />
          {/* Wall-text legibility: the room falls away under the labels. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--color-ground)_0%,color-mix(in_srgb,var(--color-ground)_55%,transparent)_30%,transparent_55%)] opacity-90"
          />
        </div>

        <section
          id="entrance"
          data-stop="entrance"
          tabIndex={-1}
          aria-labelledby="entrance-heading"
          className="relative outline-none lg:flex lg:min-h-[calc(100svh-4rem)] lg:items-end"
        >
          <div className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[16/10] lg:hidden">
            <WalkPlate
              id="hero-plate"
              tight
              station={{ kind: "entrance" }}
              works={works}
              width={900}
              height={1000}
              className="size-full"
            />
          </div>
          <Container className="pt-10 pb-[clamp(2.5rem,1rem+5vw,6rem)]">
            <p className="smallcaps">
              Enfilade <span aria-hidden>·</span> a retrospective,{" "}
              {spanLabel(span)}
            </p>
            <h1
              id="entrance-heading"
              className="mt-6 -ml-[0.04em] max-w-[11ch] text-name"
            >
              {profile.name}
            </h1>
            <p className="mt-8 max-w-[30ch] font-display text-statement">
              {profile.headline}.
            </p>
            <dl className="mt-10 grid max-w-xl grid-cols-3 gap-6 border-t border-line pt-5">
              <div>
                <dt className="smallcaps">Works</dt>
                <dd className="mt-1 numeral text-[1.75rem] leading-none">
                  {all.length}
                </dd>
              </div>
              <div>
                <dt className="smallcaps">Practising since</dt>
                <dd className="mt-1 numeral text-[1.75rem] leading-none">
                  {since ?? "Now"}
                </dd>
              </div>
              <div>
                <dt className="smallcaps">Studio</dt>
                <dd className="mt-1 text-[1.0625rem] leading-tight font-medium">
                  {profile.location}
                </dd>
              </div>
            </dl>
            <div className="mt-10 flex flex-wrap gap-3">
              <a href="#walk" className={buttonClass()}>
                Walk through the works <span aria-hidden>↓</span>
              </a>
              <Link
                href="/projects"
                className={buttonClass({ variant: "outline" })}
              >
                Catalogue of works
              </Link>
            </div>
          </Container>
        </section>

        <Chronology experience={experience} />

        {selected.length > 0 ? (
          <section
            id="walk"
            aria-labelledby="walk-heading"
            className="relative scroll-mt-4"
          >
            <Container className="pt-section lg:pt-[18svh]">
              <div className="lg:panel max-w-md lg:p-8">
                <p className="smallcaps">
                  Gallery{" "}
                  <span className="numeral-italic text-[1.0625rem] tracking-normal normal-case">
                    I
                  </span>{" "}
                  <span aria-hidden>·</span> Selected works
                </p>
                <h2 id="walk-heading" className="mt-4 text-h2">
                  {selected.length === 1
                    ? "One work, in its own light"
                    : `${capital(spell(selected.length))} works, each in its own light`}
                </h2>
                <p className="mt-4 text-soft">
                  <span className="lg:hidden">
                    Scroll to walk from one to the next.
                  </span>
                  <span className="max-lg:hidden">
                    Scroll, or press <kbd className="font-label">→</kbd> and{" "}
                    <kbd className="font-label">←</kbd>, to walk from one to the
                    next.
                  </span>{" "}
                  Every work has a catalogue entry.
                </p>
              </div>
            </Container>
            <ol className="mt-section lg:mt-0">
              {selected.map((exhibit) => (
                <li
                  key={exhibit.project.id}
                  id={`stop-${exhibit.n}`}
                  data-stop={exhibit.n}
                  tabIndex={-1}
                  className="outline-none lg:flex lg:min-h-svh lg:items-center"
                >
                  <Container className="grid gap-6 pb-16 lg:pb-0">
                    <div className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[16/10] lg:hidden">
                      <WalkPlate
                        id={`plate-${exhibit.n}`}
                        tight
                        station={{
                          kind: "work",
                          n: exhibit.n,
                          side: exhibit.side,
                        }}
                        works={works}
                        focus={exhibit.n}
                        width={900}
                        height={1000}
                        className="size-full"
                      />
                    </div>
                    <WallLabel
                      exhibit={exhibit}
                      className={cn(
                        "w-full lg:max-w-[27rem]",
                        exhibit.side === -1
                          ? "lg:justify-self-end"
                          : "lg:justify-self-start"
                      )}
                    />
                  </Container>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <section
          id="exit"
          data-stop="exit"
          tabIndex={-1}
          aria-labelledby="rest-heading"
          className="relative outline-none lg:flex lg:min-h-svh lg:items-center lg:pb-28"
        >
          <Container>
            <div className="panel max-w-2xl p-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
              <p className="smallcaps">
                {selected.length > 0
                  ? "Also in the collection"
                  : "The collection"}
              </p>
              <h2 id="rest-heading" className="mt-4 text-h2">
                {rest.length === 0
                  ? all.length === 0
                    ? "The rooms are still being hung"
                    : "Every work is on the walk"
                  : `${capital(spell(rest.length))} ${selected.length > 0 ? "more " : ""}${rest.length === 1 ? "work" : "works"}, in the catalogue`}
              </h2>
              {rest.length === 0 ? (
                <p className="mt-4 text-soft">
                  {all.length === 0
                    ? "Nothing is on view yet. The catalogue fills as the works arrive."
                    : "Nothing waits in the side rooms: every work in the collection hangs on the walk above."}
                </p>
              ) : (
                <ul className="mt-6 border-t border-line">
                  {rest.map((exhibit) => (
                    <li key={exhibit.project.id}>
                      <Link
                        href={`/projects/${exhibit.project.slug}`}
                        className="group grid min-h-12 grid-cols-[3.5rem_minmax(0,1fr)_auto] items-baseline gap-3 border-b border-line py-3"
                      >
                        <span className="smallcaps">
                          {catalogueNumber(exhibit.n).replace("No. ", "")}
                        </span>
                        <span className="work-title text-[1.5rem] leading-tight transition-colors duration-(--duration-ui) fine:group-hover:text-patina">
                          {exhibit.project.name}
                        </span>
                        <span className="text-sm text-soft max-sm:hidden">
                          {exhibit.project.year ?? "Undated"} ·{" "}
                          <Collection status={exhibit.project.status} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-6">
                <Link
                  href="/projects"
                  className={buttonClass({ variant: "outline" })}
                >
                  The full catalogue, {all.length}{" "}
                  {all.length === 1 ? "work" : "works"}
                </Link>
              </p>
            </div>
          </Container>
        </section>
      </Walkthrough>

      <Container
        as="section"
        aria-labelledby="now-heading"
        className="relative mt-section grid gap-10 border-t border-line pt-10 lg:grid-cols-12"
      >
        <div className="lg:col-span-4">
          <p className="smallcaps">Currently on view</p>
          <h2 id="now-heading" className="mt-4 text-h3">
            What I am working on now
          </h2>
          <p className="mt-4">
            <Link href="/now" className={`text-soft ${linkClass}`}>
              The full notice, and the log
            </Link>
          </p>
        </div>
        <ol className="grid gap-x-10 sm:grid-cols-2 lg:col-span-8">
          {now.items.slice(0, 4).map((item, i) => (
            <li
              key={item.text}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-2 border-b border-line py-4"
            >
              <span
                aria-hidden
                className="numeral-italic text-[1.25rem] text-faint"
              >
                {i + 1}.
              </span>
              <p>
                {item.link ? (
                  <a {...hrefProps(item.link)} className={linkClass}>
                    {item.text}
                  </a>
                ) : (
                  item.text
                )}
              </p>
            </li>
          ))}
        </ol>
      </Container>
    </Page>
  );
}
