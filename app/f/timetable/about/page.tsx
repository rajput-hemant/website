import type { Metadata } from "next";
import Link from "next/link";
import { Ticket } from "@/flavors/timetable/components/about/ticket";
import { CopyEmail } from "@/flavors/timetable/components/site/copy-email";
import {
  Canopy,
  PlatformSection,
} from "@/flavors/timetable/components/site/furniture";
import { Page } from "@/flavors/timetable/components/site/page";
import { SceneView } from "@/flavors/timetable/components/site/scene-view";
import {
  PostsPoster,
  PylonPoster,
} from "@/flavors/timetable/components/site/view-posters";
import {
  Container,
  ExternalLink,
  RichText,
} from "@/flavors/timetable/components/ui";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getExperience,
  getProfile,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The station guide: who runs this station, its facilities, its history, and the desk. */
export default async function AboutPage() {
  const [profile, skills, education, roles, site] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getExperience(),
    getSiteIdentity(),
  ]);
  const first = roles
    .map((role) => role.startDate)
    .sort()
    .at(0);
  const validFrom = first ? formatMonthYear(first) : "Today";
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <Canopy
        platform="4"
        kicker="Station guide"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Based in", value: profile.location },
          { label: "On the roster", value: `${total} skills` },
        ]}
        scene="about"
      />

      <Container className="mt-section">
        <h2 className="sr-only">The ticket</h2>
        <Ticket
          number={`${site.initials}-${first?.slice(0, 4) ?? "0000"}-0${skills.length}${education.length}`}
          fields={[
            { label: "Passenger", value: site.name },
            { label: "Class", value: profile.headline },
            { label: "From", value: profile.location },
            { label: "Valid from", value: validFrom },
          ]}
        >
          <RichText
            value={profile.bio}
            className="max-w-[62ch] text-lead leading-snug font-medium"
          />
        </Ticket>
      </Container>

      {skills.length > 0 ? (
        <PlatformSection
          id="roster"
          kicker="Staff roster"
          title="Who works this station"
          className="relative max-sm:[&_h2]:pr-14"
          aside={
            <SceneView
              id="pylon"
              poster={<PylonPoster />}
              className="h-28 w-14 cursor-grab touch-pan-y active:cursor-grabbing max-sm:absolute max-sm:top-[calc(3px+1rem)] max-sm:right-gutter max-sm:h-20 max-sm:w-10"
            />
          }
        >
          <table className="w-full border-collapse text-left max-md:block">
            <caption className="sr-only">
              The staff roster: each duty, the skills that cover it and how many
              are on shift.
            </caption>
            <thead className="max-md:sr-only">
              <tr className="border-b-[3px] border-rule-strong font-mono text-mono-xs tracking-[0.1em] text-ink-soft uppercase">
                <th scope="col" className="w-12 py-3 pr-4 font-semibold">
                  Shift
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Duty
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  On shift
                </th>
                <th scope="col" className="py-3 text-right font-semibold">
                  Staff
                </th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {skills.map((group, i) => (
                <tr
                  key={group.id}
                  data-scene-item={`facility:${group.id}`}
                  data-scene-label={`${group.title}|${group.items.length} on shift`}
                  className="border-b border-rule align-top max-md:grid max-md:grid-cols-[3rem_minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-2 max-md:py-4 fine:hover:bg-surface"
                >
                  <td className="py-4 pr-4 font-mono text-mono-sm font-bold max-md:p-0">
                    {String.fromCharCode(65 + (i % 26))}
                    {String(i + 1).padStart(2, "0")}
                  </td>
                  <th
                    scope="row"
                    className="py-4 pr-4 text-lead font-extrabold max-md:p-0"
                  >
                    {group.title}
                  </th>
                  <td className="py-4 pr-4 max-md:col-span-3 max-md:row-start-2 max-md:p-0">
                    <ul className="flex flex-wrap gap-1.5">
                      {group.items.map((item) => (
                        <li
                          key={item}
                          className="rounded-[3px] border-[1.5px] border-rule-strong px-2 pt-1 pb-0.5 text-sm font-semibold"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="py-4 text-right font-mono text-mono font-bold max-md:col-start-3 max-md:row-start-1 max-md:p-0">
                    {group.items.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 font-mono text-mono-xs text-ink-soft">
            {skills.length} duties, {total} staff on the roster.
          </p>
        </PlatformSection>
      ) : null}

      {education.length > 0 ? (
        <PlatformSection
          id="history"
          kicker="Previous stations"
          title="Education"
          aside={
            <SceneView
              id="posts"
              poster={<PostsPoster count={education.length} />}
              className="h-16 w-36"
            />
          }
        >
          <ol className="relative">
            {education.map((entry) => (
              <li
                key={entry.id}
                data-scene-item={`history:${entry.id}`}
                data-scene-label={`${entry.degree}|${years(entry.startYear, entry.endYear)}`}
                className="relative grid gap-x-6 gap-y-1 py-5 pl-11 sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
              >
                {/* The old line runs down past every station it called at. */}
                <span
                  aria-hidden
                  className="absolute top-0 bottom-0 left-[0.6875rem] w-1.5 bg-rule-strong [li:first-child>&]:top-6 [li:last-child>&]:bottom-auto [li:last-child>&]:h-6"
                />
                <span
                  aria-hidden
                  className="absolute top-5 left-0 size-7 rounded-full border-[4px] border-rule-strong bg-surface"
                />
                <span className="font-mono text-mono font-bold">
                  {years(entry.startYear, entry.endYear)}
                </span>
                <span>
                  <b className="block text-lead font-extrabold">
                    {entry.degree}
                  </b>
                  <span className="text-ink-soft">
                    {entry.institution}, {entry.location}
                  </span>
                </span>
                {entry.score ? (
                  <span className="font-mono text-mono-sm text-ink-soft sm:text-right">
                    {entry.score}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </PlatformSection>
      ) : null}

      <PlatformSection id="desk" kicker="Information desk" title="Reach me">
        <ul className="grid gap-x-10 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
          <li>
            <a
              href={`mailto:${profile.email}`}
              className="text-lead font-extrabold underline decoration-2 underline-offset-[0.2em]"
            >
              {profile.email}
            </a>
            <div>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center font-mono text-mono-sm font-semibold tracking-[0.06em] text-ink-soft uppercase fine:hover:text-ink"
              />
            </div>
          </li>
          {profile.links.map((link) => (
            <li key={link.url}>
              <ExternalLink
                href={link.url}
                className="inline-flex min-h-11 items-center text-lead font-bold"
              >
                {link.label}
              </ExternalLink>
            </li>
          ))}
          <li>
            <Link
              href="/resume"
              className="inline-flex min-h-11 items-center text-lead font-bold underline decoration-rule-strong decoration-2 underline-offset-[0.22em]"
            >
              Printed guide (resume)
            </Link>
          </li>
          {profile.resumeUrl ? (
            <li>
              <ExternalLink
                href={profile.resumeUrl}
                className="inline-flex min-h-11 items-center text-lead font-bold"
              >
                Hosted resume
              </ExternalLink>
            </li>
          ) : null}
          <li>
            <Link
              href="/ask"
              className="inline-flex min-h-11 items-center text-lead font-bold underline decoration-rule-strong decoration-2 underline-offset-[0.22em]"
            >
              Ask a question in public
            </Link>
          </li>
        </ul>
      </PlatformSection>
    </Page>
  );
}
