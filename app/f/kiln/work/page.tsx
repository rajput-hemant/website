import type { Metadata } from "next";
import Link from "next/link";
import { KilnLog } from "@/flavors/kiln/components/catalogue/kiln-log";
import { Page } from "@/flavors/kiln/components/site/page";
import { Container } from "@/flavors/kiln/components/ui/container";
import { ExternalLink } from "@/flavors/kiln/components/ui/external-link";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import { PageHeader } from "@/flavors/kiln/components/ui/page-header";
import { RichText } from "@/flavors/kiln/components/ui/rich-text";
import { SectionHead } from "@/flavors/kiln/components/ui/section-head";
import { roomOf } from "@/flavors/kiln/content";
import { kilnLog, pad2 } from "@/flavors/kiln/lib/catalogue";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The kiln log enlarged: the firing chart, then each firing's full entry, newest first. */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const firings = kilnLog(experience, today);
  const months = firings.length
    ? Math.max(...firings.map((f) => f.end)) -
      Math.min(...firings.map((f) => f.start)) +
      1
    : 0;
  const first = firings.at(-1);

  return (
    <Page>
      <PageHeader
        room={roomOf("/work")}
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Firings", value: firings.length },
          { label: "Months at the kiln", value: months },
          ...(first
            ? [
                {
                  label: "First firing",
                  value: formatMonthYear(first.role.startDate),
                },
              ]
            : []),
        ]}
      />

      <Container className="mt-14">
        <KilnLog
          firings={firings}
          hrefFor={(id) => `#${id}`}
          headingLevel="p"
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="notes-heading"
        className="mt-section"
      >
        <SectionHead
          id="notes-heading"
          kicker="Each firing, newest first"
          title={
            <>
              Notes from the <em>kiln</em>
            </>
          }
        />
        <ol>
          {firings.map(({ role, n, tenure, current }) => (
            <li
              key={role.id}
              id={role.id}
              className="grid scroll-mt-8 gap-x-10 gap-y-5 border-b border-line py-10 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="label figures">
                  Firing {pad2(n)} <span aria-hidden>·</span>{" "}
                  {current ? (
                    <b className="font-semibold text-accent">In the kiln</b>
                  ) : (
                    "Fired"
                  )}
                </p>
                <h3 className="mt-3 text-[clamp(2rem,1.3rem+2.4vw,3.25rem)] leading-[1]">
                  {role.company}
                </h3>
                <p className="mt-3 text-lead text-soft">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                  <dt className="label">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="label">Length</dt>
                  <dd>{tenure}</dd>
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
                  <p className="font-display text-[clamp(1.375rem,1.1rem+0.9vw,1.875rem)] leading-snug font-medium italic">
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
                          className="mt-2 size-1.5 rounded-full bg-accent"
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
          Skills and education are kept in{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            the studio
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
