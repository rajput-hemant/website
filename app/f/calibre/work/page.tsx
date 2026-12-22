import type { Metadata } from "next";
import Link from "next/link";
import {
  WindRecord,
  type WindArc,
} from "@/flavors/calibre/components/dial/wind-record";
import { Page } from "@/flavors/calibre/components/site/page";
import { Container } from "@/flavors/calibre/components/ui/container";
import { ExternalLink } from "@/flavors/calibre/components/ui/external-link";
import { linkClass } from "@/flavors/calibre/components/ui/link-class";
import { RichText } from "@/flavors/calibre/components/ui/rich-text";
import { serviceRecord, span } from "@/flavors/calibre/lib/movement";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

/** This edition names the page for what it holds, and says so truly. */
const page = {
  ...sitePage("/work"),
  title: "Experience",
  description:
    "Every role, newest first, as arcs on a service record you can wind back through the months.",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The service record you can wind: one large subdial whose hand steps
 * back through the months, lighting the role under it, then every entry
 * in full, newest first, for reading and print.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const record = serviceRecord(experience, today);
  const entries = record.arcs.map((arc, i) => ({
    ...arc,
    n: record.arcs.length - i,
    tenure: formatTenure(arc.role.startDate, arc.role.endDate ?? today),
  }));
  const winding: WindArc[] = entries.map(
    ({ role, n, ring, from, to, current }) => ({
      id: role.id,
      n,
      company: role.company,
      title: role.title,
      span: span(role),
      note: role.note ?? null,
      ring,
      from,
      to,
      current,
    })
  );
  const first = experience.at(-1);

  return (
    <Page>
      {/* A compact head: the instrument is the page, and it fits one screen. */}
      <Container className="pt-6 md:pt-8">
        <div className="grid items-end gap-x-12 gap-y-3 border-b border-line pb-5 lg:grid-cols-[auto_minmax(0,1fr)]">
          <div>
            <p className="spec">
              <span className="font-display-italic text-base tracking-normal normal-case">
                III
              </span>{" "}
              · Service record
            </p>
            <h1 className="mt-2 font-display text-[clamp(2.75rem,2rem+3vw,4.75rem)] leading-[0.9]">
              Experience
            </h1>
          </div>
          <div className="grid gap-2 lg:justify-items-end lg:text-right">
            <p className="max-w-[46ch] text-soft">{page.description}</p>
            <dl className="flex flex-wrap gap-x-5 gap-y-1 spec lg:justify-end">
              <div className="flex gap-1.5">
                <dt>Arcs</dt>
                <dd className="text-ink tabular-nums">
                  {record.arcs.length} roles
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt>Span</dt>
                <dd className="text-ink tabular-nums">
                  {record.months} months
                </dd>
              </div>
              {first ? (
                <div className="hidden gap-1.5 sm:flex">
                  <dt>First entry</dt>
                  <dd className="text-ink tabular-nums">
                    {formatMonthYear(first.startDate)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </Container>

      <Container
        as="section"
        aria-labelledby="wind-heading"
        className="mt-6 md:mt-8"
      >
        <h2 id="wind-heading" className="sr-only">
          Wind the record
        </h2>
        <WindRecord
          months={record.months}
          start={record.start}
          rings={record.rings}
          years={record.years}
          arcs={winding}
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="notes-heading"
        className="mt-section"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line-strong pb-4">
          <h2
            id="notes-heading"
            className="font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none"
          >
            Entries in the <em className="font-display-italic">record</em>
          </h2>
          <p className="spec">Newest first · {entries.length} entries</p>
        </div>
        <ol>
          {entries.map(({ role, n, tenure, current }) => (
            <li
              key={role.id}
              id={role.id}
              className="grid scroll-mt-8 gap-x-10 gap-y-5 border-b border-line py-10 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="spec">
                  Arc {pad2(n)} · {span(role)} ·{" "}
                  {current ? <b className="text-steel">Running</b> : "Serviced"}
                </p>
                <h3 className="mt-3 text-[clamp(2rem,1.3rem+2.4vw,3.25rem)] leading-[1]">
                  {role.company}
                </h3>
                <p className="mt-3 text-lead font-medium">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                  <dt className="spec">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="spec">Length</dt>
                  <dd>{tenure}</dd>
                  <dt className="spec">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="spec">Where</dt>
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
                          className="mt-2 size-1.5 rounded-full bg-steel"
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
            bench notes
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
