import type { Metadata } from "next";
import Link from "next/link";
import { RoomPlate } from "@/flavors/enfilade/components/plates/room-plate";
import { buttonClass } from "@/flavors/enfilade/components/primitives/button";
import { linkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { Stage } from "@/flavors/enfilade/components/scene/stage";
import { CopyEmail } from "@/flavors/enfilade/components/site/copy-email";
import { Page } from "@/flavors/enfilade/components/site/page";
import { Collection } from "@/flavors/enfilade/components/works/wall-label";
import { WorkFigure } from "@/flavors/enfilade/components/works/work-figure";
import {
  capital,
  catalogueNumber,
  exhibits,
  practiceSince,
  spanLabel,
  spell,
  yearSpan,
} from "@/flavors/enfilade/lib/gallery";
import { encodePlan, planWork } from "@/flavors/enfilade/lib/scene/hall";
import { cn } from "@/flavors/enfilade/lib/utils";

import { labExperiments } from "@/content/lab";
import {
  getExperience,
  getNow,
  getProfile,
  getProjects,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

const plural = (n: number, one: string, many: string) =>
  `${capital(spell(n))} ${n === 1 ? one : many}`;

/**
 * The foyer. The title wall stands at the door, and through it the whole
 * axis: every doorway lined up, the works small in the distance. Below it
 * the gallery guide (four doorways, one a gallery), the highlights standing
 * in a row on their plinths, and the visitor information.
 */
export default async function HomePage() {
  const [profile, experience, projects, now, skills] = await Promise.all([
    getProfile(),
    getExperience(),
    getProjects(),
    getNow(),
    getSkills(),
  ]);
  const all = exhibits(orderProjectsForCatalog(projects));
  const featured = all.filter((exhibit) => exhibit.project.featured);
  const highlights = featured.length > 0 ? featured : all.slice(0, 4);
  const works = all.map(planWork);
  const plan = encodePlan({ focus: 0, works });
  const since = practiceSince(experience);
  const span = yearSpan(projects);
  const materials = skills.reduce((sum, group) => sum + group.items.length, 0);

  const galleries = [
    {
      href: "/projects",
      numeral: "I",
      name: "Works",
      room: "The axis of rooms",
      count: plural(all.length, "work", "works"),
    },
    {
      href: "/work",
      numeral: "II",
      name: "Experience",
      room: "The chronology, in cases",
      count: plural(experience.length, "role", "roles"),
    },
    {
      href: "/lab",
      numeral: "III",
      name: "Lab",
      room: "The project space",
      count: plural(labExperiments.length, "study", "studies"),
    },
    {
      href: "/about",
      numeral: "IV",
      name: "About",
      room: "The biography wall",
      count: plural(materials, "material", "materials"),
    },
  ];

  return (
    <Page>
      <section
        id="foyer"
        aria-labelledby="title-heading"
        className="relative isolate lg:flex lg:min-h-[calc(100svh-4rem)] lg:items-end"
      >
        <div
          data-print="hide"
          className="absolute inset-0 -z-10 hidden lg:block"
        >
          <Stage
            route="home"
            plan={plan}
            poster={
              <RoomPlate
                id="foyer-stage"
                station={{ kind: "foyer" }}
                works={works}
                // Wider than the 16:10 the vantages are composed for, so on
                // the stages a desktop gives the hero (16:10 to 9:5) the
                // plate fills by height and crops its sides, keeping the
                // live camera's vertical lens: still and live match.
                width={1800}
                height={1000}
                className="size-full"
              />
            }
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--color-ground)_0%,color-mix(in_srgb,var(--color-ground)_94%,transparent)_30%,color-mix(in_srgb,var(--color-ground)_55%,transparent)_44%,transparent_60%),linear-gradient(0deg,var(--color-ground)_0%,transparent_22%)]"
          />
        </div>
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-sunk sm:aspect-[16/10] lg:hidden">
          <RoomPlate
            id="foyer-plate"
            tight
            station={{ kind: "entrance" }}
            works={works}
            width={900}
            height={1000}
            className="size-full"
          />
        </div>
        <div className="mx-auto w-full max-w-[100rem] px-gutter pt-10 pb-[clamp(2.5rem,1rem+6vw,7rem)]">
          <p className="smallcaps">
            Enfilade <span aria-hidden>·</span> a retrospective,{" "}
            {spanLabel(span)}
          </p>
          <h1
            id="title-heading"
            className="mt-6 -ml-[0.04em] max-w-[11ch] text-name"
          >
            {profile.name}
          </h1>
          <p className="mt-8 max-w-[30ch] font-display text-statement">
            {profile.headline}.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/projects" className={buttonClass()}>
              Walk the rooms <span aria-hidden>→</span>
            </Link>
            <a href="#guide" className={buttonClass({ variant: "outline" })}>
              The gallery guide
            </a>
          </div>
        </div>
      </section>

      <section
        id="guide"
        aria-labelledby="guide-heading"
        className="mx-auto mt-section w-full max-w-[100rem] scroll-mt-6 px-gutter"
      >
        <div className="grid gap-6 border-b border-line-strong pb-6 lg:grid-cols-12 lg:items-end">
          <h2 id="guide-heading" className="text-h2 lg:col-span-7">
            Four galleries on one axis
          </h2>
          <p className="max-w-[44ch] text-soft lg:col-span-5">
            The doorways line up, so from any room you see the next. Go in
            order, or straight through the door you want.
          </p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-5 lg:grid-cols-4">
          {galleries.map((gallery) => (
            <li key={gallery.href}>
              <Link
                href={gallery.href}
                className="doorway-card group grid gap-3 outline-offset-4 sm:gap-5"
              >
                <span aria-hidden className="doorway-view">
                  <span className="doorway-frame" />
                  <span className="doorway-frame" />
                  <span className="doorway-frame" />
                  <span className="doorway-frame" />
                  <span className="doorway-light" />
                </span>
                <span className="grid gap-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-display text-h3 max-sm:text-[1.5rem]">
                      <span className="numeral-italic text-patina">
                        {gallery.numeral}
                      </span>{" "}
                      {gallery.name}
                    </span>
                    <span
                      aria-hidden
                      className="text-soft transition-transform duration-(--duration-ui) fine:group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </span>
                  <span className="text-soft">{gallery.room}</span>
                  <span className="smallcaps">{gallery.count}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {highlights.length > 0 ? (
        <section
          id="highlights"
          aria-labelledby="highlights-heading"
          className="mx-auto mt-section w-full max-w-[100rem] px-gutter"
        >
          <p className="smallcaps">Highlights of the exhibition</p>
          <h2 id="highlights-heading" className="mt-4 max-w-[18ch] text-h2">
            {highlights.length === 1
              ? "One work to begin with"
              : `${capital(spell(highlights.length))} works to begin with`}
          </h2>
          <p className="mt-4 max-w-[52ch] text-soft">
            Each project stands as one work. Its form is the kind of thing it
            is, read from its stack (a web app a stack, an API a colonnade, a
            website an arch); its cast is its collection; its height ranks its
            stack against the rest, with a notch on the plinth for each tool;
            and the older it is, the deeper its patina.
          </p>
          <ol
            className={cn(
              "mt-12 grid grid-cols-2 gap-x-5 gap-y-12 border-b-8 border-scene-floor sm:gap-x-8",
              highlights.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
            )}
          >
            {highlights.map((exhibit) => (
              <li key={exhibit.project.id} className="grid content-end">
                <Link
                  href={`/projects/${exhibit.project.slug}`}
                  className="group grid gap-4 outline-offset-4"
                >
                  <WorkFigure
                    form={exhibit.form}
                    material={exhibit.material}
                    height={exhibit.height}
                    tools={exhibit.tools}
                    patina={exhibit.patina}
                    className="mx-auto h-auto w-[min(100%,13rem)] transition-transform duration-(--duration-walk) ease-(--ease-walk) fine:group-hover:-translate-y-1"
                  />
                  <span className="grid gap-1 pb-6">
                    <span className="smallcaps">
                      {catalogueNumber(exhibit.n)}
                    </span>
                    <span className="work-title text-[clamp(1.625rem,1.3rem+1vw,2.25rem)] leading-[1.02] transition-colors duration-(--duration-ui) fine:group-hover:text-patina">
                      {exhibit.project.name}
                    </span>
                    {/* Year and collection share a line when they fit; when
                        the collection wraps, its dot falls outside the clip,
                        so no line ends on a hanging separator. */}
                    <span className="block overflow-hidden text-sm text-soft">
                      <span className="-ml-4 flex flex-wrap">
                        <span className="ml-4">
                          {exhibit.project.year ?? "Undated"}
                        </span>
                        <span className="relative ml-4 before:absolute before:-left-[0.7rem] before:content-['·']">
                          <Collection status={exhibit.project.status} />
                        </span>
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section
        id="visit"
        aria-labelledby="visit-heading"
        className="mx-auto mt-section grid w-full max-w-[100rem] gap-x-14 gap-y-10 px-gutter lg:grid-cols-12"
      >
        <div className="lg:col-span-4">
          <p className="smallcaps">Visitor information</p>
          <h2 id="visit-heading" className="mt-4 text-h3">
            Plan your visit
          </h2>
          <dl className="mt-8 grid grid-cols-[8rem_minmax(0,1fr)] gap-x-4 gap-y-4 border-t border-line pt-5">
            <dt className="pt-1 smallcaps">Studio</dt>
            <dd>{profile.location}</dd>
            <dt className="pt-1 smallcaps">Practising since</dt>
            <dd>{since ?? "Now"}</dd>
            <dt className="pt-1 smallcaps">Enquiries</dt>
            <dd className="grid justify-items-start">
              <a href={`mailto:${profile.email}`} className={linkClass}>
                {profile.email}
              </a>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center smallcaps fine:hover:text-ink"
              />
            </dd>
            <dt className="pt-1 smallcaps">Questions</dt>
            <dd>
              <Link href="/ask" className={linkClass}>
                Write in the visitor book
              </Link>
            </dd>
          </dl>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <p className="flex flex-wrap items-baseline justify-between gap-3 smallcaps">
            <span>Currently on view</span>
            <span>Rehung {formatDate(now.updatedAt)}</span>
          </p>
          <ol className="mt-4 border-t border-line-strong">
            {now.items.slice(0, 4).map((item, i) => (
              <li
                key={item.text}
                className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-3 border-b border-line py-5"
              >
                <span
                  aria-hidden
                  className="numeral-italic text-[1.5rem] text-faint"
                >
                  {i + 1}.
                </span>
                <p className="text-lead">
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
          <p className="mt-5">
            <Link href="/now" className={`text-soft ${linkClass}`}>
              Everything on view now, and the exhibition log
            </Link>
          </p>
        </div>
      </section>
    </Page>
  );
}
