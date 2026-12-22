import type { Metadata } from "next";
import Link from "next/link";
import { TuningPendulum } from "@/flavors/ringdown/components/particulars/tuning-pendulum";
import { CopyEmail } from "@/flavors/ringdown/components/site/copy-email";
import { Page } from "@/flavors/ringdown/components/site/page";
import { ExternalLink } from "@/flavors/ringdown/components/ui/external-link";
import { RichText } from "@/flavors/ringdown/components/ui/rich-text";
import { roman } from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  lengthText,
  notchLength,
  period,
  periodText,
} from "@/flavors/ringdown/lib/harmonograph/pendulum";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The instrument's particulars, as a maker's catalogue sets them out: the
 * description (the bio), then the pendulum a reader can retune, its rod
 * notched once for every group of skills, with the groups in a table of
 * particulars beside it; the maker's plate (education); and where to write.
 */
export default async function AboutPage() {
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const notches = skills.map((g) => ({
    id: g.id,
    title: g.title,
    count: g.items.length,
  }));

  return (
    <Page>
      <div className="rd-about">
        <header className="rd-about-head">
          <p className="label">Part V · Biography · Particulars of the maker</p>
          <h1 className="rd-about-title">{page.title}</h1>
          <p className="rd-about-where caption">
            {profile.name}, {profile.location}
          </p>
          <RichText value={profile.bio} className="rd-about-bio" />
        </header>

        {skills.length > 0 ? (
          <section aria-labelledby="tuning-heading" className="rd-about-tuning">
            <div className="rd-about-pendulum">
              <TuningPendulum notches={notches} />
            </div>
            <div className="rd-about-particulars">
              <h2 id="tuning-heading" className="rd-about-h2">
                Particulars
              </h2>
              <p className="mt-2 text-sm text-soft">
                {total} skills in {skills.length} groups, one notch on the rod
                for each. The lower the bob, the longer and slower the swing.
              </p>
              <dl className="rd-groups">
                {skills.map((group, i) => {
                  const length = notchLength(i, skills.length);
                  return (
                    <div
                      key={group.id}
                      data-group={group.id}
                      className="rd-group"
                    >
                      <dt className="rd-group-head">
                        <span aria-hidden className="rd-group-num">
                          {roman(i + 1)}
                        </span>
                        <button
                          type="button"
                          data-tune={group.id}
                          data-voice="tap"
                          className="rd-group-name"
                        >
                          {group.title}
                          <span className="sr-only">: set the bob here</span>
                        </button>
                        <span className="rd-group-period figures">
                          {lengthText(length)} · {periodText(period(length))}
                        </span>
                      </dt>
                      <dd className="rd-group-items">
                        {group.items.join(", ")}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </section>
        ) : null}

        {education.length > 0 ? (
          <section aria-labelledby="plate-heading" className="rd-maker">
            <h2 id="plate-heading" className="label">
              The maker&apos;s plate · Education
            </h2>
            <ol className="rd-maker-plate">
              {education.map((entry) => (
                <li key={entry.id} className="rd-maker-entry">
                  <span className="rd-maker-years figures">
                    {years(entry.startYear, entry.endYear)}
                  </span>
                  <span className="rd-maker-degree">{entry.degree}</span>
                  <span className="rd-maker-school">
                    {entry.institution}, {entry.location}
                  </span>
                  {entry.score ? (
                    <span className="rd-maker-score label">{entry.score}</span>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <section aria-labelledby="reach-heading" className="rd-address">
          <h2 id="reach-heading" className="label">
            Correspondence
          </h2>
          <p className="rd-address-line">
            Letters to{" "}
            <a href={`mailto:${profile.email}`} className="rd-address-mail">
              {profile.email}
            </a>
          </p>
          <ul className="rd-address-links">
            <li>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center label fine:hover:text-ink"
              />
            </li>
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
              <Link
                href="/resume"
                className="inline-flex min-h-11 items-center"
              >
                Curriculum vitae
              </Link>
            </li>
            <li>
              <Link href="/ask" className="inline-flex min-h-11 items-center">
                Ask in public
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </Page>
  );
}
