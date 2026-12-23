import type { Metadata } from "next";
import Link from "next/link";
import { Orrery } from "@/flavors/almanac/components/almanac/orrery";
import { CopyEmail } from "@/flavors/almanac/components/site/copy-email";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import { ExternalLink } from "@/flavors/almanac/components/ui/external-link";
import { actionLinkClass } from "@/flavors/almanac/components/ui/link-class";
import { RichText } from "@/flavors/almanac/components/ui/rich-text";
import { pad2 } from "@/flavors/almanac/lib/almanac";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The observer: the account in their own words, the instruments (skills), the training and the station. */
export default async function AboutPage() {
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <div className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
        <RunningHead href="/about" folio={`Station: ${profile.location}`} />

        {/* On paper the account and the orrery stand side by side. */}
        <div className="mt-6 grid gap-x-14 gap-y-12 lg:grid-cols-12 print:grid-cols-2 print:gap-x-8">
          <section
            aria-labelledby="observer-heading"
            className="min-w-0 lg:col-span-6"
          >
            <h1 id="observer-heading" className="text-display">
              The <em>observer</em>
            </h1>
            <p className="mt-4 max-w-[36ch] italic-serif text-lead text-soft">
              {page.description}
            </p>
            <RichText
              value={profile.bio}
              className="mt-8 max-w-[40ch] text-[clamp(1.375rem,1.1rem+0.9vw,1.875rem)] leading-[1.32]"
            />
            <p className="mt-6 italic-serif text-lead text-soft">
              {profile.name}, at {profile.location}
            </p>
          </section>

          {skills.length > 0 ? (
            <section
              aria-labelledby="orrery-heading"
              className="min-w-0 lg:col-span-6"
            >
              <h2 id="orrery-heading" className="rule-double caps">
                The orrery of instruments · {total} in {skills.length} cases
              </h2>
              <Orrery
                groups={skills.map((g) => ({
                  id: g.id,
                  title: g.title,
                  items: g.items,
                }))}
                className="mt-4"
              />
            </section>
          ) : null}
        </div>

        {skills.length > 0 ? (
          <section aria-labelledby="instruments-heading" className="mt-section">
            <h2 id="instruments-heading" className="rule-double caps">
              The instruments, case by case
            </h2>
            <table className="mt-2 w-full border-collapse">
              <caption className="sr-only">
                Skills: each case of instruments and what it holds
              </caption>
              <tbody>
                {skills.map((group, i) => (
                  <tr
                    key={group.id}
                    className="border-b border-line align-baseline"
                  >
                    <th
                      scope="row"
                      className="w-[14rem] py-4 pr-6 text-left text-lead font-normal max-md:block max-md:w-auto max-md:pb-0"
                    >
                      <span aria-hidden className="mr-3 mono text-faint">
                        {pad2(i + 1)}
                      </span>
                      {group.title}
                    </th>
                    <td className="py-4 text-soft max-md:block max-md:pt-1">
                      {group.items.join(" · ")}
                    </td>
                    <td className="w-20 py-4 text-right mono text-faint max-md:hidden">
                      {group.items.length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}

        <div className="mt-section grid gap-x-14 gap-y-14 lg:grid-cols-12">
          {education.length > 0 ? (
            <section
              aria-labelledby="training-heading"
              className="min-w-0 lg:col-span-7"
            >
              <h2 id="training-heading" className="rule-double caps">
                Where the observer trained
              </h2>
              <ol>
                {education.map((entry) => (
                  <li
                    key={entry.id}
                    className="grid gap-x-8 gap-y-1 border-b border-line py-5 sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
                  >
                    <span className="text-lead figures">
                      {years(entry.startYear, entry.endYear)}
                    </span>
                    <span>
                      <b className="block text-lead font-normal">
                        {entry.degree}
                      </b>
                      <span className="italic-serif text-soft">
                        {entry.institution}, {entry.location}
                      </span>
                    </span>
                    {entry.score ? (
                      <span className="mono text-faint sm:text-right">
                        {entry.score}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <section
            aria-labelledby="station-heading"
            className="min-w-0 lg:col-span-5"
          >
            <h2 id="station-heading" className="rule-double caps">
              Write to the station
            </h2>
            <address className="mt-4 grid gap-1 not-italic">
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex min-h-11 items-center text-h3 break-all fine:hover:text-accent"
              >
                {profile.email}
              </a>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center justify-self-start caps print:hidden fine:hover:text-ink"
              />
            </address>
            <ul className="mt-4 grid border-t border-line">
              {profile.links.map((link) => (
                <li key={link.url} className="border-b border-line">
                  <ExternalLink
                    href={link.url}
                    className="inline-flex min-h-11 items-center text-lead"
                  >
                    {link.label}
                  </ExternalLink>
                </li>
              ))}
              <li className="border-b border-line">
                <Link href="/resume" className={actionLinkClass}>
                  The abstract (resume)
                </Link>
              </li>
              <li className="border-b border-line">
                <Link href="/ask" className={actionLinkClass}>
                  Write a letter in public
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </Page>
  );
}
