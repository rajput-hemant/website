import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { OpticalPath } from "@/flavors/lens/components/path/optical-path";
import { PlateList } from "@/flavors/lens/components/plates/plate-list";
import {
  BenchLayout,
  Kicker,
} from "@/flavors/lens/components/site/bench-layout";
import { Page } from "@/flavors/lens/components/site/page";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/lens/components/ui/link-class";
import { Ray } from "@/flavors/lens/components/ui/ray";
import { SectionHead } from "@/flavors/lens/components/ui/section-head";
import {
  pad2,
  platesOf,
  prescription,
  yearsOn,
} from "@/flavors/lens/lib/optics";
import { pageView, projectView } from "@/flavors/lens/lib/views";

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
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

/**
 * The index: the name, then the work as plates on the left while the bench
 * stays in view on the right, its glass turning as you read. Pointing at a
 * plate puts it under the glass.
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const ordered = orderProjectsForCatalog(projects);
  const featured = ordered.filter((project) => project.featured);
  const shown = featured.length >= 3 ? featured : ordered.slice(0, 6);
  const plates = platesOf(ordered);
  const shownPlates = plates.filter((plate) =>
    shown.some((project) => project.id === plate.id)
  );
  const path = prescription(experience, new Date());
  const years = yearsOn(path);
  const recent = [...experience]
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
    .slice(0, 4);

  return (
    <Page>
      <BenchLayout
        head={
          <>
            <Kicker plate="Index">{profile.location}</Kicker>
            <h1 className="mt-6 -ml-[0.06em] text-display [overflow-wrap:anywhere]">
              {site.name}
            </h1>
            <p className="mt-8 max-w-[34ch] text-lead text-soft">
              {profile.headline}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-2">
              <Link href="/projects" className={actionLinkClass}>
                See the work
                <Ray />
              </Link>
              <Link href="/about" className={quietLinkClass}>
                About
              </Link>
            </div>
          </>
        }
        bench={
          <Bench
            route="index"
            className="size-full"
            plate={pageView({
              id: "index",
              kicker: `Plate 00 / ${pad2(plates.length)}`,
              title: site.name,
              left: profile.location,
              right: `${years} years on the bench`,
            })}
            plates={plates.map((plate) => projectView(plate, plates.length))}
          />
        }
      >
        <section
          aria-labelledby="work-heading"
          className="mt-[clamp(4rem,2rem+6vw,9rem)]"
        >
          <SectionHead
            id="work-heading"
            kicker={`${pad2(shownPlates.length)} of ${pad2(plates.length)} plates`}
            title={
              <>
                Selected <em className="font-italic">work</em>
              </>
            }
            aside={
              /* Only true while the glass is live and something can point. */
              <span className="invisible fine:in-data-scene-live:visible">
                Point at a plate to see it through the glass
              </span>
            }
            className="border-b-0"
          />
          <PlateList plates={shownPlates} projects={shown} />
          <p className="mt-6">
            <Link href="/projects" className={actionLinkClass}>
              All {plates.length} plates
              <Ray />
            </Link>
          </p>
        </section>

        <section aria-labelledby="path-heading" className="mt-section">
          <SectionHead
            id="path-heading"
            kicker="Prescription"
            title={
              <>
                The optical <em className="font-italic">path</em>
              </>
            }
            aside={
              <span>
                {path.elements.length} elements · {path.from} to now
              </span>
            }
          />
          <OpticalPath path={path} className="mt-8" />
          <ol className="mt-8 border-b border-line">
            {recent.map((role) => (
              <li
                key={role.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 border-t border-line py-4"
              >
                <span className="min-w-0">
                  <span className="block text-[1.0625rem]">{role.company}</span>
                  <span className="block text-sm text-soft">{role.title}</span>
                </span>
                <span className="micro">
                  {formatMonthYear(role.startDate)}
                  {role.endDate ? "" : " · now"}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-6">
            <Link href="/work" className={actionLinkClass}>
              The full prescription
              <Ray />
            </Link>
          </p>
        </section>
      </BenchLayout>
    </Page>
  );
}
