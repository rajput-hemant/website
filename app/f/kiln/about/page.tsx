import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/flavors/kiln/components/site/copy-email";
import { Page } from "@/flavors/kiln/components/site/page";
import { FiringChart } from "@/flavors/kiln/components/studio/firing-chart";
import { ExternalLink } from "@/flavors/kiln/components/ui/external-link";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import { RichText } from "@/flavors/kiln/components/ui/rich-text";
import { kilnLog, pad2 } from "@/flavors/kiln/lib/catalogue";
import {
  firingCurve,
  GLAZE_STEP,
  heatFor,
} from "@/flavors/kiln/lib/firing-curve";

import { sitePage } from "@/content/site";
import { getEducation, getExperience, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The studio: the career as a firing curve on pyrometer paper, which the
 * visitor reads month by month; the maker's statement; the materials store
 * (skills) as labelled bins; the training (the bisque); commissions.
 */
export default async function AboutPage() {
  const [profile, skills, education, experience] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getExperience(),
  ]);
  const firings = kilnLog(experience, new Date());
  const curve = firingCurve(
    firings.map((f) => ({
      id: f.role.id,
      company: f.role.company,
      title: f.role.title,
      start: f.start,
      // A role that ended left in its last month; the next may start in it.
      end: f.role.endDate ? f.end - 1 : f.end,
    })),
    education.map((e) => ({ id: e.id, label: e.degree, year: e.endYear }))
  );
  const roles = Object.fromEntries(
    firings.map((f) => [
      f.role.id,
      { company: f.role.company, title: f.role.title, n: f.n },
    ])
  );
  const schools = [...education]
    .sort((a, b) => a.endYear - b.endYear)
    .map((e) => `${e.degree}, ${e.endYear}`);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,0.8rem+2vw,3rem)]">
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-end">
          <div>
            <p className="label">
              Kiln Book <span aria-hidden>·</span> the studio, a firing chart
            </p>
            <h1 className="mt-3 -ml-[0.04em] text-title">
              {profile.name}, <em>at the kiln</em>
            </h1>
          </div>
          <p className="text-soft">
            The career as one firing. Schooling is the bisque; since then the
            heat counts the roles in the kiln at once, {heatFor(1)} °C for one
            and {GLAZE_STEP} °C more for each beside it.{" "}
            <span data-print="hide">
              Drag across the chart to read any month.
            </span>
          </p>
        </div>
        <FiringChart
          curve={curve}
          roles={roles}
          schools={schools}
          className="mt-8"
        />
      </div>

      <section
        aria-labelledby="statement-heading"
        className="mx-auto mt-section grid w-full max-w-[96rem] gap-x-14 gap-y-6 px-gutter lg:grid-cols-[18rem_minmax(0,1fr)]"
      >
        <div>
          <h2 id="statement-heading" className="label">
            The maker&apos;s statement
          </h2>
          <p className="mt-3 folio-italic text-[1.25rem] text-soft">
            {profile.name}, {profile.location}
          </p>
        </div>
        <RichText
          value={profile.bio}
          className="max-w-[46ch] font-display text-[clamp(1.5rem,1rem+1.4vw,2.375rem)] leading-[1.22]"
        />
      </section>

      {skills.length > 0 ? (
        <section
          aria-labelledby="store-heading"
          className="mx-auto mt-section w-full max-w-[96rem] px-gutter"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line-strong pb-3">
            <h2 id="store-heading" className="text-h2">
              The materials <em>store</em>
            </h2>
            <p className="label">
              Skills: {total} materials in {skills.length} bins
            </p>
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {skills.map((group, i) => (
              <li key={group.id} className="bin">
                <p className="bin-label">
                  <span className="label figures">Bin {pad2(i + 1)}</span>
                  <span className="block font-display text-[1.5rem] leading-tight font-semibold">
                    {group.title}
                  </span>
                </p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <li key={item} className="bin-item">
                      {item}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mx-auto mt-section grid w-full max-w-[96rem] gap-x-14 gap-y-14 px-gutter lg:grid-cols-2">
        {education.length > 0 ? (
          <section aria-labelledby="bisque-heading">
            <h2 id="bisque-heading" className="label">
              Training <span aria-hidden>·</span> the bisque firing
            </h2>
            <ol className="mt-4 border-t border-line-strong">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid gap-x-6 gap-y-1 border-b border-line py-4 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]"
                >
                  <span className="label text-ink figures">
                    {years(entry.startYear, entry.endYear)}
                  </span>
                  <span>
                    <b className="block font-display text-[1.375rem] leading-tight font-semibold">
                      {entry.degree}
                    </b>
                    <span className="text-soft">
                      {entry.institution}, {entry.location}
                    </span>
                  </span>
                  {entry.score ? (
                    <span className="label sm:text-right">{entry.score}</span>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <section aria-labelledby="reach-heading">
          <h2 id="reach-heading" className="label">
            Commissions and correspondence
          </h2>
          <a
            href={`mailto:${profile.email}`}
            className={`${linkClass} mt-4 inline-flex min-h-11 max-w-full items-center font-display text-h3 [overflow-wrap:anywhere]`}
          >
            {profile.email}
          </a>
          <div>
            <CopyEmail
              email={profile.email}
              className="inline-flex min-h-11 items-center label fine:hover:text-ink"
            />
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-7 gap-y-1">
            {profile.links.map((link) => (
              <li key={link.url}>
                <ExternalLink
                  href={link.url}
                  className="inline-flex min-h-11 items-center font-medium"
                >
                  {link.label}
                </ExternalLink>
              </li>
            ))}
            <li>
              <Link
                href="/resume"
                className={`${linkClass} inline-flex min-h-11 items-center font-medium`}
              >
                The kiln log (resume)
              </Link>
            </li>
            <li>
              <Link
                href="/ask"
                className={`${linkClass} inline-flex min-h-11 items-center font-medium`}
              >
                Ask in public
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </Page>
  );
}
