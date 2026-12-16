import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/broadside/components/site/page";
import { Container } from "@/flavors/broadside/components/ui/container";
import { ExternalLink } from "@/flavors/broadside/components/ui/external-link";
import { linkClass } from "@/flavors/broadside/components/ui/link-class";
import { PageHeader } from "@/flavors/broadside/components/ui/page-header";
import { RichText } from "@/flavors/broadside/components/ui/rich-text";
import { SectionHead } from "@/flavors/broadside/components/ui/section-head";
import { CareerLine } from "@/flavors/broadside/components/work/career-line";
import { careerLine, roleYears } from "@/flavors/broadside/lib/career";
import { pad2 } from "@/flavors/broadside/lib/plates";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The career as a line, then each role in full, newest first. */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const line = careerLine(experience, today);
  const first = experience.at(-1);

  return (
    <Page>
      <PageHeader
        n="02"
        kicker="Experience"
        title="Experience"
        lede={page.description}
        meta={[
          { label: "Roles", value: pad2(experience.length) },
          { label: "Years", value: `${line.years}+` },
          ...(first
            ? [{ label: "Since", value: formatMonthYear(first.startDate) }]
            : []),
        ]}
      />

      <Container className="mt-section">
        <CareerLine line={line} />
      </Container>

      <Container
        as="section"
        aria-labelledby="roles-heading"
        className="mt-section"
      >
        <SectionHead id="roles-heading" n="Every role" title="Newest first" />
        <ol>
          {experience.map((role, i) => (
            <li
              key={role.id}
              id={role.id}
              className="grid scroll-mt-24 gap-x-10 gap-y-6 border-b border-line-strong py-12 lg:grid-cols-12"
            >
              <div className="lg:col-span-5">
                <p className="meta">
                  Nº {pad2(experience.length - i)} / {roleYears(role)}
                  {role.endDate === undefined ? (
                    <b className="ml-3 rounded-full bg-signal px-2 py-0.5 font-semibold text-on-signal">
                      Now
                    </b>
                  ) : null}
                </p>
                <h3 className="mt-4 text-h2 [overflow-wrap:anywhere]">
                  {role.company}
                </h3>
                <p className="mt-3 text-lead font-semibold">{role.title}</p>
                <dl className="mt-6 grid max-w-sm grid-cols-[5.5rem_1fr] gap-y-2 text-sm">
                  <dt className="meta">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="meta">Length</dt>
                  <dd>{formatTenure(role.startDate, role.endDate ?? today)}</dd>
                  <dt className="meta">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="meta">Where</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="mt-5">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center text-sm font-medium"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 lg:col-span-7">
                {role.note ? (
                  <p className="text-[clamp(1.375rem,1rem+1.1vw,2rem)] leading-[1.2] font-semibold tracking-[-0.02em]">
                    {role.note}
                  </p>
                ) : null}
                <RichText value={role.body} className="mt-5 text-soft" />
                {role.highlights.length > 0 ? (
                  <ul className="mt-7 grid gap-3">
                    {role.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2 leading-snug"
                      >
                        <span
                          aria-hidden
                          className="mt-2 size-2 rounded-full bg-signal shadow-[0_0_0_1px_var(--color-line-strong)]"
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
        <p className="mt-8 text-soft">
          Skills and education are on the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            about page
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
