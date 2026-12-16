import type { Metadata } from "next";
import Link from "next/link";
import { Disc } from "@/flavors/runout/components/discography/disc";
import { Page } from "@/flavors/runout/components/site/page";
import { Container } from "@/flavors/runout/components/ui/container";
import { ExternalLink } from "@/flavors/runout/components/ui/external-link";
import { linkClass } from "@/flavors/runout/components/ui/link-class";
import { PageHeader } from "@/flavors/runout/components/ui/page-header";
import { RichText } from "@/flavors/runout/components/ui/rich-text";
import { roleYears, yearsSpan } from "@/flavors/runout/lib/release";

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
 * The discography: every role as a record, newest first, one band a year,
 * with its dates, terms and notes set like a session listing.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const roles = experience.map((role, i) => ({
    role,
    n: experience.length - i,
    tenure: formatTenure(role.startDate, role.endDate ?? today),
    ...roleYears(role, today),
  }));
  const first = roles.at(-1);
  const last = roles[0];

  return (
    <Page>
      <PageHeader
        number={2}
        kicker="Experience"
        title="Discography"
        lede={page.description}
        meta={[
          { label: "Sessions", value: `${roles.length} roles` },
          ...(first && last
            ? [
                {
                  label: "Years",
                  value: yearsSpan(first.from, last.current ? null : last.to),
                },
              ]
            : []),
          ...(first
            ? [
                {
                  label: "First session",
                  value: formatMonthYear(first.role.startDate),
                },
              ]
            : []),
        ]}
      />

      <Container
        as="section"
        aria-label="Every role, newest first"
        className="mt-[clamp(3rem,2rem+3vw,5rem)]"
      >
        <ol className="border-t border-line-strong">
          {roles.map(({ role, n, tenure, from, to, current }) => (
            <li
              key={role.id}
              id={role.id}
              className="grid scroll-mt-8 gap-x-12 gap-y-6 border-b border-line py-12 lg:grid-cols-12"
            >
              <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] content-start gap-x-5 lg:col-span-5 lg:grid-cols-[8rem_minmax(0,1fr)]">
                <Disc
                  id={role.id}
                  from={from}
                  to={to}
                  current={current}
                  className="w-full"
                />
                <div className="min-w-0">
                  <p className="mono">
                    <span className="text-ink">
                      {String(n).padStart(2, "0")}
                    </span>{" "}
                    · {yearsSpan(from, current ? null : to)}
                    {current ? (
                      <b className="font-normal text-accent"> · Current</b>
                    ) : null}
                  </p>
                  <h2 className="mt-3 text-h2 [overflow-wrap:anywhere]">
                    {role.company}
                  </h2>
                  <p className="mt-2 text-lead">{role.title}</p>
                </div>
                <dl className="col-span-2 mt-6 grid grid-cols-[6rem_minmax(0,1fr)] gap-y-1.5 text-sm">
                  <dt className="mono">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="mono">Length</dt>
                  <dd>{tenure}</dd>
                  <dt className="mono">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="mono">Recorded at</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="col-span-2 mt-3">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center text-sm"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 lg:col-span-6 lg:col-start-7">
                {role.note ? (
                  <p className="text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug font-light tracking-[-0.015em]">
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
                          className="mt-[0.55em] size-1.5 rounded-full border border-accent"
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
          Repertoire and training are in the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            liner notes
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
