import type { Metadata } from "next";
import Link from "next/link";
import { Drum } from "@/flavors/nephele/components/barograph/drum";
import { Page } from "@/flavors/nephele/components/site/page";
import { Container } from "@/flavors/nephele/components/ui/container";
import { ExternalLink } from "@/flavors/nephele/components/ui/external-link";
import { linkClass } from "@/flavors/nephele/components/ui/link-class";
import { RichText } from "@/flavors/nephele/components/ui/rich-text";
import { recordOf } from "@/flavors/nephele/lib/barograph";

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
 * The observer's record: the roles wound on a barograph drum, the trace
 * rising where they overlapped, turned to any month by its range or by
 * drawing the paper; then every role in full, newest first.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const first = experience.at(-1);
  const current = experience.filter((role) => !role.endDate).length;
  const oldest = [...experience].reverse();
  const record = recordOf(oldest, today);

  return (
    <Page>
      <div className="nf-record">
        <header className="nf-record-head">
          <div>
            <p className="label">The observer&rsquo;s record</p>
            <h1 className="mt-5 text-title">Experience</h1>
            <p className="mt-5 max-w-[38ch] text-lead text-soft">
              {page.description}
            </p>
          </div>
          <dl className="nf-log-particulars">
            <div>
              <dt className="label">Roles</dt>
              <dd className="figures">{experience.length}</dd>
            </div>
            <div>
              <dt className="label">Held now</dt>
              <dd className="figures">{current}</dd>
            </div>
            {first ? (
              <div>
                <dt className="label">On the drum since</dt>
                <dd className="figures">{formatMonthYear(first.startDate)}</dd>
              </div>
            ) : null}
          </dl>
        </header>

        <section aria-labelledby="drum-heading" className="nf-record-drum">
          <div className="nf-log-section-head">
            <h2 id="drum-heading" className="text-h2">
              The barograph
            </h2>
            <p className="max-w-[48ch] text-sm text-soft">
              The record wound on a drum. The pen rises where roles overlapped
              and falls between them; wind the drum to any month to read what
              was held.
            </p>
          </div>
          <Drum record={record} roles={oldest} />
        </section>
      </div>

      <Container
        as="section"
        aria-labelledby="notes-heading"
        className="mt-section"
      >
        <div className="nf-log-section-head">
          <h2 id="notes-heading" className="text-h2">
            The record in full
          </h2>
          <p className="text-sm text-soft">Every role, newest first.</p>
        </div>
        <ol>
          {experience.map((role) => (
            <li
              key={role.id}
              id={role.id}
              className="nf-entry-role grid scroll-mt-8 gap-x-10 gap-y-5 border-b border-line py-10 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="label">
                  {formatMonthYear(role.startDate)} to{" "}
                  {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  {role.endDate ? null : (
                    <span className="text-accent"> · Current</span>
                  )}
                </p>
                <h3 className="mt-3 text-[clamp(1.875rem,1.3rem+2vw,3rem)] leading-[1]">
                  {role.company}
                </h3>
                <p className="mt-3 text-lead font-medium">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                  <dt className="label">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="label">Length</dt>
                  <dd>{formatTenure(role.startDate, role.endDate ?? today)}</dd>
                  <dt className="label">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="label">Where</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="mt-4">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center text-sm font-medium"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 lg:col-span-7 lg:col-start-6">
                {role.note ? (
                  <p className="text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug font-medium tracking-[-0.015em]">
                    {role.note}
                  </p>
                ) : null}
                <RichText value={role.body} className="mt-5 text-soft" />
                {role.highlights.length > 0 ? (
                  <ul className="mt-6 grid gap-2.5">
                    {role.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-snug"
                      >
                        <span
                          aria-hidden
                          className="mt-2 size-1.5 rounded-full bg-ink"
                        />
                        {highlight}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {role.continuedFrom || role.continuedInto ? (
                  <p className="mt-6 text-sm text-soft">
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
                        .
                      </>
                    ) : null}
                  </p>
                ) : null}
                {role.endNote ? (
                  <p className="mt-2 text-sm text-soft">
                    Ended: {role.endNote}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-soft">
          Skills and education are in the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            biography
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
