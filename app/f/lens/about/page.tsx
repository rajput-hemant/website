import type { Metadata } from "next";
import Link from "next/link";
import { FocusRings } from "@/flavors/lens/components/rings/focus-rings";
import { CopyEmail } from "@/flavors/lens/components/site/copy-email";
import { Page } from "@/flavors/lens/components/site/page";
import { RayTrace } from "@/flavors/lens/components/trace/ray-trace";
import { ExternalLink } from "@/flavors/lens/components/ui/external-link";
import { actionLinkClass } from "@/flavors/lens/components/ui/link-class";
import { Ray } from "@/flavors/lens/components/ui/ray";
import { RichText } from "@/flavors/lens/components/ui/rich-text";
import { pad2, prescription, yearsOn } from "@/flavors/lens/lib/optics";

import { sitePage } from "@/content/site";
import { getEducation, getExperience, getProfile, getSkills } from "@/lib/data";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The prescription: who, in my own words; the career drawn as a live ray
 * trace you can disturb; the tools engraved on the rings of a barrel; the
 * schooling as the mount; and the address.
 */
export default async function AboutPage() {
  const [profile, skills, education, experience] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getExperience(),
  ]);
  const path = prescription(experience, new Date());
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const elements = path.elements.map((element) => ({
    id: element.role.id,
    n: element.n,
    company: element.role.company,
    title: element.role.title,
    start: element.start,
    months: element.months,
    current: element.current,
  }));

  return (
    <Page>
      <header className="mx-auto max-w-[100rem] px-gutter pt-[clamp(2.5rem,1rem+5vw,6rem)]">
        <p className="micro">
          <span className="text-ink">Plate 04</span> · The prescription ·{" "}
          {profile.location}
        </p>
        <h1 className="mt-5 -ml-[0.05em] text-title">{page.title}</h1>
        <RichText
          value={profile.bio}
          className="mt-10 max-w-[30ch] text-[clamp(1.75rem,1rem+2.6vw,3.5rem)] leading-[1.12] font-light tracking-[-0.03em] lg:ml-[33%]"
        />
        <p className="mt-6 micro lg:ml-[33%]">
          {profile.name}, {profile.location}
        </p>
      </header>

      <section
        aria-labelledby="trace-heading"
        className="mx-auto mt-section max-w-[100rem] px-gutter"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-t border-ink pt-4">
          <h2 id="trace-heading" className="text-h2">
            The <em>prescription</em>
          </h2>
          <p className="max-w-[46ch] text-sm text-soft">
            Each role is an element, as thick as it was long, standing at its
            dates. The beam comes to focus today.
            <span data-print="hide">
              {" "}
              Tilt the light, or drag an element off the axis, and the rays are
              traced again.
            </span>
          </p>
        </div>
        <RayTrace
          elements={elements}
          span={path.span}
          origin={path.origin}
          className="mt-10"
        />
        <ol className="mt-8 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...path.elements].reverse().map((element) => (
            <li
              key={element.role.id}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-2 border-t border-line py-4"
            >
              <span className="pt-1 micro">{pad2(element.n)}</span>
              <span className="min-w-0">
                <span className="block">{element.role.company}</span>
                <span className="block text-sm text-soft">
                  {element.role.title}
                </span>
                <span className="mt-1 block micro">
                  {formatMonthYear(element.role.startDate)} to{" "}
                  {element.role.endDate
                    ? formatMonthYear(element.role.endDate)
                    : "now"}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4">
          <Link href="/work" className={actionLinkClass}>
            Every element in full, {yearsOn(path)} years
            <Ray />
          </Link>
        </p>
      </section>

      {skills.length > 0 ? (
        <section
          aria-labelledby="tools-heading"
          className="mx-auto mt-section max-w-[100rem] px-gutter"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pb-6">
            <h2 id="tools-heading" className="text-h2">
              The <em>barrel</em>
            </h2>
            <p className="max-w-[46ch] text-sm text-soft">
              {total} tools engraved on {skills.length} rings.
              <span data-print="hide"> Turn a ring to read round it.</span>
            </p>
          </div>
          <FocusRings groups={skills} />
        </section>
      ) : null}

      <div className="mx-auto mt-section grid max-w-[100rem] gap-x-16 gap-y-14 px-gutter lg:grid-cols-2">
        {education.length > 0 ? (
          <section aria-labelledby="mount-heading">
            <h2 id="mount-heading" className="micro">
              <span className="text-ink">The mount</span> · where I learned
            </h2>
            <ol className="mt-5 border-t border-ink">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid gap-x-6 gap-y-1 border-b border-line py-5 sm:grid-cols-[8rem_minmax(0,1fr)]"
                >
                  <span className="figure text-sm">
                    {years(entry.startYear, entry.endYear)}
                  </span>
                  <span>
                    <b className="block text-lead font-normal">
                      {entry.degree}
                    </b>
                    <span className="text-soft">
                      {entry.institution}, {entry.location}
                    </span>
                    {entry.score ? (
                      <span className="mt-1 block micro">{entry.score}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <section aria-labelledby="cap-heading">
          <h2 id="cap-heading" className="micro">
            <span className="text-ink">The cap</span> · write to me
          </h2>
          <div className="mt-5 border-t border-ink pt-5">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-11 items-center text-h3 font-light break-all underline decoration-line-strong underline-offset-[0.2em] fine:hover:text-beam"
            >
              {profile.email}
            </a>
            <CopyEmail
              email={profile.email}
              data-print="hide"
              className="ml-1 inline-flex min-h-11 items-center micro fine:hover:text-ink"
            />
            <ul className="mt-6 grid gap-x-8 sm:grid-cols-2">
              {profile.links.map((link) => (
                <li key={link.url}>
                  <ExternalLink
                    href={link.url}
                    className="inline-flex min-h-11 items-center"
                  >
                    {link.label}
                  </ExternalLink>
                </li>
              ))}
              <li>
                <Link href="/resume" className={actionLinkClass}>
                  The data sheet
                  <Ray />
                </Link>
              </li>
              <li>
                <Link href="/ask" className={actionLinkClass}>
                  Ask in the open
                  <Ray />
                </Link>
              </li>
            </ul>
          </div>
        </section>
      </div>
    </Page>
  );
}
