import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "@/flavors/enfilade/components/primitives/external-link";
import { linkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { RichText } from "@/flavors/enfilade/components/primitives/rich-text";
import { Page } from "@/flavors/enfilade/components/site/page";
import { Chronology } from "@/flavors/enfilade/components/works/chronology";
import { DocentMarker } from "@/flavors/enfilade/components/works/docent-marker";
import { capital, pad2, spell } from "@/flavors/enfilade/lib/gallery";
import { markerPlan } from "@/flavors/enfilade/lib/objects";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Gallery II: the chronology wall at the door, then the room of cases.
 * Each role is a vitrine with its label rail in front; as a case comes up
 * the screen its glass bed tilts up from the floor plan to face the
 * visitor (a CSS scroll-driven tilt, flat with motion off), and what lies
 * in it is the role's note, its account and its highlights as objects. On
 * the chronology wall the docent's marker slides along the year rail and
 * lights the roles open in the month it stands at.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const entries = experience.map((role, i) => ({
    role,
    n: experience.length - i,
    tenure: formatTenure(role.startDate, role.endDate ?? today),
    current: role.endDate === undefined,
  }));

  return (
    <Page>
      <div className="mx-auto w-full max-w-[100rem] px-gutter pt-[clamp(2.5rem,1.5rem+4vw,6rem)]">
        <p className="smallcaps">
          Gallery{" "}
          <span className="numeral-italic text-[1.0625rem] tracking-normal normal-case">
            II
          </span>{" "}
          <span aria-hidden>·</span> The chronology, in cases
        </p>
        <h1 className="mt-6 -ml-[0.04em] text-display">Experience</h1>
        <p className="mt-6 max-w-[40ch] text-lead text-soft">
          {page.description}
        </p>
      </div>

      <Chronology
        experience={experience}
        full
        marker={<DocentMarker {...markerPlan(experience, today)} />}
      />

      <section
        aria-labelledby="cases-heading"
        className="mx-auto w-full max-w-[100rem] px-gutter"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-5">
          <h2 id="cases-heading" className="text-h2">
            The cases
          </h2>
          <p className="smallcaps">
            {experience.length === 0
              ? "No cases yet"
              : `${capital(spell(experience.length))} ${experience.length === 1 ? "case" : "cases"}, newest first`}
          </p>
        </div>
        <ol className="grid gap-[clamp(3rem,2rem+4vw,7rem)] py-[clamp(3rem,2rem+4vw,7rem)]">
          {entries.map(({ role, n, tenure, current }) => (
            <li
              key={role.id}
              id={role.id}
              className="vitrine grid scroll-mt-8 gap-x-12 gap-y-6 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="smallcaps">
                  Case {pad2(n)} <span aria-hidden>·</span>{" "}
                  {current ? (
                    <b className="font-medium text-patina">On view</b>
                  ) : (
                    "Closed"
                  )}
                </p>
                <h3 className="mt-3 text-[clamp(2rem,1.3rem+2.4vw,3.25rem)] leading-[1]">
                  {role.company}
                </h3>
                <p className="mt-3 text-lead font-medium">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 border-t border-line pt-4 text-sm">
                  <dt className="smallcaps">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="smallcaps">Length</dt>
                  <dd>{tenure}</dd>
                  <dt className="smallcaps">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="smallcaps">Where</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="mt-3">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center text-sm font-medium"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="vitrine-case min-w-0 lg:col-span-8">
                <div className="vitrine-bed p-[clamp(1.25rem,0.8rem+2vw,3rem)]">
                  {role.note ? (
                    <p className="font-display text-[clamp(1.5rem,1.1rem+1.2vw,2.25rem)] leading-[1.18]">
                      {role.note}
                    </p>
                  ) : null}
                  <RichText value={role.body} className="mt-5 text-soft" />
                  {role.highlights.length > 0 ? (
                    <ul
                      aria-label="In the case"
                      className="mt-8 grid gap-3 sm:grid-cols-2"
                    >
                      {role.highlights.map((highlight, i) => (
                        <li
                          key={highlight}
                          className="vitrine-object grid grid-cols-[2rem_minmax(0,1fr)] gap-2 p-3.5 text-[0.9375rem] leading-snug"
                        >
                          <span
                            aria-hidden
                            className="numeral-italic text-patina"
                          >
                            {String.fromCharCode(97 + (i % 26))}.
                          </span>
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {role.continuedFrom || role.continuedInto || role.endNote ? (
                    <p className="mt-6 border-t border-line pt-4 text-sm text-soft">
                      {role.continuedFrom ? (
                        <>
                          Continued from{" "}
                          <a
                            href={`#${role.continuedFrom.id}`}
                            className={`text-ink ${linkClass}`}
                          >
                            {role.continuedFrom.company}
                          </a>
                          {role.continuedFrom.note
                            ? `, ${role.continuedFrom.note}`
                            : ""}
                          .{" "}
                        </>
                      ) : null}
                      {role.continuedInto ? (
                        <>
                          Continued into{" "}
                          <a
                            href={`#${role.continuedInto.id}`}
                            className={`text-ink ${linkClass}`}
                          >
                            {role.continuedInto.company}
                          </a>
                          {role.continuedInto.note
                            ? `, ${role.continuedInto.note}`
                            : ""}
                          .{" "}
                        </>
                      ) : null}
                      {role.endNote ? <>Ended: {role.endNote}</> : null}
                    </p>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ol>
        <p className="pb-8 text-soft">
          Skills and training hang on the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            biography wall
          </Link>
          .
        </p>
      </section>
    </Page>
  );
}
