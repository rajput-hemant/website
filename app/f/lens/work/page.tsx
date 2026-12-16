import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { OpticalPath } from "@/flavors/lens/components/path/optical-path";
import { Page } from "@/flavors/lens/components/site/page";
import { Container } from "@/flavors/lens/components/ui/container";
import { ExternalLink } from "@/flavors/lens/components/ui/external-link";
import { linkClass } from "@/flavors/lens/components/ui/link-class";
import { PageHeader } from "@/flavors/lens/components/ui/page-header";
import { RichText } from "@/flavors/lens/components/ui/rich-text";
import { SectionHead } from "@/flavors/lens/components/ui/section-head";
import { pad2, prescription, yearsOn } from "@/flavors/lens/lib/optics";
import { pageView } from "@/flavors/lens/lib/views";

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
 * The prescription: the career as an optical path, one element per role,
 * then every element's entry, newest first.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const path = prescription(experience, today);
  const entries = [...path.elements].reverse().map((element) => ({
    ...element,
    tenure: formatTenure(element.role.startDate, element.role.endDate ?? today),
  }));

  return (
    <Page>
      <PageHeader
        plate="02"
        kicker="Prescription"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Elements", value: `${path.elements.length} roles` },
          { label: "Path", value: `${yearsOn(path)} years` },
          { label: "From", value: String(path.from) },
        ]}
        bench={
          <Bench
            route="work"
            className="size-full"
            plate={pageView({
              id: "work",
              kicker: `Plate 02 · ${path.elements.length} elements`,
              title: page.title,
              left: "Prescription",
              right: `${path.from} to now`,
            })}
          />
        }
      />

      <Container
        as="section"
        aria-labelledby="path-heading"
        className="mt-section"
      >
        <SectionHead
          id="path-heading"
          kicker="Light enters at the first role and comes to focus today"
          title={
            <>
              The optical <em className="font-italic">path</em>
            </>
          }
          aside={<span>Element width is time in the role</span>}
        />
        <OpticalPath path={path} className="mt-10" />
      </Container>

      <Container
        as="section"
        aria-labelledby="entries-heading"
        className="mt-section pb-section"
      >
        <SectionHead
          id="entries-heading"
          kicker="Every element"
          title="Newest first"
        />
        <ol>
          {entries.map(({ role, n, tenure, current }) => (
            <li
              key={role.id}
              id={role.id}
              className="grid scroll-mt-8 gap-x-16 gap-y-6 border-b border-line py-12 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="micro">
                  Element {pad2(n)} ·{" "}
                  {current ? (
                    <span className="text-beam">In the path now</span>
                  ) : (
                    formatMonthYear(role.startDate)
                  )}
                </p>
                <h3 className="mt-4 text-h2 font-light">{role.company}</h3>
                <p className="mt-3 text-lead">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                  <dt className="micro">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="micro">Length</dt>
                  <dd>{tenure}</dd>
                  <dt className="micro">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="micro">Where</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="mt-4">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center text-sm"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 lg:col-span-7 lg:col-start-6">
                {role.note ? (
                  <p className="text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug font-light tracking-[-0.02em]">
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
                          className="mt-[0.7em] h-px w-3 bg-beam"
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
            colophon
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
