import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "@/flavors/enfilade/components/primitives/external-link";
import { linkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { RichText } from "@/flavors/enfilade/components/primitives/rich-text";
import { CopyEmail } from "@/flavors/enfilade/components/site/copy-email";
import { Page } from "@/flavors/enfilade/components/site/page";
import { DadoStrip } from "@/flavors/enfilade/components/wall/dado-strip";
import { WallLight } from "@/flavors/enfilade/components/wall/wall-light";
import { practiceSince } from "@/flavors/enfilade/lib/gallery";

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
 * Gallery IV, the biography wall: one long wall text in vinyl between the
 * cornice and the dado rail, the chronology strip along the rail, and
 * below it, at the height a hand reaches, the object labels: materials by
 * kind, training and where to write.
 */
export default async function AboutPage() {
  const [profile, skills, education, experience] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getExperience(),
  ]);
  const since = practiceSince(experience);

  return (
    <Page>
      <section aria-labelledby="about-heading" className="bio-wall">
        <WallLight />
        <div className="mx-auto w-full max-w-[100rem] px-gutter pt-[clamp(3rem,2rem+5vw,7rem)] pb-[clamp(3rem,2rem+4vw,6rem)]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <p className="smallcaps">
              Gallery{" "}
              <span className="numeral-italic text-[1.0625rem] tracking-normal normal-case">
                IV
              </span>{" "}
              <span aria-hidden>·</span> The biography wall
            </p>
            <p className="smallcaps">
              {profile.location}
              {since ? (
                <>
                  {" "}
                  <span aria-hidden>·</span> practising since {since}
                </>
              ) : null}
            </p>
          </div>
          <h1
            id="about-heading"
            className="mt-8 -ml-[0.04em] text-display [overflow-wrap:anywhere]"
          >
            {page.title}
          </h1>
          <p className="mt-4 max-w-[36ch] text-lead text-soft">
            {page.description}
          </p>
          <div className="mt-12 grid gap-x-14 gap-y-10 lg:grid-cols-12 lg:items-end">
            <RichText
              value={profile.bio}
              className="font-display text-[clamp(1.75rem,1.1rem+2.2vw,3.5rem)] leading-[1.14] lg:col-span-8 [&_p+p]:mt-6"
            />
            <dl className="panel grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 self-end p-6 text-sm lg:col-span-4">
              <dt className="col-span-2 font-display text-[1.75rem] leading-tight">
                <cite>{profile.name}</cite>
              </dt>
              <dd className="col-span-2 -mt-1 border-b border-line pb-3 text-soft">
                {profile.headline}
              </dd>
              <dt className="smallcaps">Studio</dt>
              <dd>{profile.location}</dd>
              <dt className="smallcaps">Practising</dt>
              <dd>{since ? `Since ${since}` : "Now"}</dd>
              <dt className="smallcaps">Roles</dt>
              <dd>{experience.length}</dd>
              <dt className="smallcaps">Materials</dt>
              <dd>
                {skills.reduce((sum, group) => sum + group.items.length, 0)} in{" "}
                {skills.length} cases
              </dd>
            </dl>
          </div>
        </div>
        <div aria-hidden className="dado-rail" />
        <section
          aria-labelledby="strip-heading"
          className="mx-auto w-full max-w-[100rem] px-gutter pt-5"
        >
          <h2 id="strip-heading" className="smallcaps">
            Chronology, along the rail
          </h2>
          <div className="mt-3">
            <DadoStrip experience={experience} />
          </div>
        </section>
        <div aria-hidden className="h-6 border-t-[6px] border-line-strong" />
      </section>

      <div className="mx-auto grid w-full max-w-[100rem] gap-x-10 gap-y-14 px-gutter pt-section lg:grid-cols-12">
        {skills.length > 0 ? (
          <section
            aria-labelledby="materials-heading"
            className="lg:col-span-7"
          >
            <h2 id="materials-heading" className="text-h3">
              Materials, by kind
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {skills.map((group, i) => (
                <li
                  key={group.id}
                  className="panel grid content-start gap-3 p-5"
                >
                  <p className="flex items-baseline justify-between gap-3 smallcaps">
                    <span>Case {i + 1}</span>
                    <span>{group.items.length} materials</span>
                  </p>
                  <h3 className="font-display text-[1.625rem] leading-tight">
                    {group.title}
                  </h3>
                  <p className="text-soft">{group.items.join(", ")}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="grid content-start gap-14 lg:col-span-4 lg:col-start-9">
          {education.length > 0 ? (
            <section aria-labelledby="training-heading">
              <h2 id="training-heading" className="text-h3">
                Training
              </h2>
              <ol className="mt-8 border-t border-line-strong">
                {education.map((entry) => (
                  <li key={entry.id} className="border-b border-line py-5">
                    <p className="smallcaps">
                      {years(entry.startYear, entry.endYear)}
                      {entry.score ? (
                        <>
                          {" "}
                          <span aria-hidden>·</span> {entry.score}
                        </>
                      ) : null}
                    </p>
                    <p className="mt-2 text-lead font-medium">{entry.degree}</p>
                    <p className="text-soft">
                      {entry.institution}, {entry.location}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <section aria-labelledby="enquiries-heading">
            <h2 id="enquiries-heading" className="text-h3">
              Enquiries
            </h2>
            <ul className="mt-8 grid gap-1 border-t border-line-strong pt-4">
              <li className="grid justify-items-start">
                <a
                  href={`mailto:${profile.email}`}
                  className={`text-lead break-all ${linkClass}`}
                >
                  {profile.email}
                </a>
                <CopyEmail
                  email={profile.email}
                  className="inline-flex min-h-11 items-center smallcaps fine:hover:text-ink"
                />
              </li>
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
                  className={`inline-flex min-h-11 items-center ${linkClass}`}
                >
                  The curriculum vitae, to take away
                </Link>
              </li>
              <li>
                <Link
                  href="/ask"
                  className={`inline-flex min-h-11 items-center ${linkClass}`}
                >
                  Write in the visitor book
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </Page>
  );
}
