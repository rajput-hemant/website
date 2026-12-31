import type { Metadata } from "next";
import Link from "next/link";
import { RunReel } from "@/flavors/fiducial/components/experience/run-reel";
import { Page } from "@/flavors/fiducial/components/site/page";
import { Container } from "@/flavors/fiducial/components/ui/container";
import { ExternalLink } from "@/flavors/fiducial/components/ui/external-link";
import { linkClass } from "@/flavors/fiducial/components/ui/link-class";
import { RichText } from "@/flavors/fiducial/components/ui/rich-text";
import { Chronology } from "@/flavors/fiducial/components/work/chronology";
import { pad2 } from "@/flavors/fiducial/lib/collection";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The chronology, then each role in full, newest first. */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const first = experience.at(-1);
  const current = experience.filter((role) => !role.endDate).length;

  return (
    <Page>
      <section aria-labelledby="work-title" className="fd-reel-wrap">
        <div className="fd-reel-head">
          <h1 id="work-title" className="fd-reel-heading">
            Experience
          </h1>
          <p className="fd-reel-lede">{page.description}</p>
          <dl className="fd-reel-figures">
            <div>
              <dt>Runs</dt>
              <dd>{pad2(experience.length)}</dd>
            </div>
            <div>
              <dt>On now</dt>
              <dd>{pad2(current)}</dd>
            </div>
            {first ? (
              <div>
                <dt>Since</dt>
                <dd>{formatMonthYear(first.startDate)}</dd>
              </div>
            ) : null}
          </dl>
        </div>
        <RunReel
          label="The runs on the reel, newest first"
          frames={experience.map((role, i) => ({
            id: role.id,
            run: `Run ${pad2(experience.length - i)}`,
            company: role.company,
            title: role.title,
            dates: `${formatMonthYear(role.startDate)} to ${role.endDate ? formatMonthYear(role.endDate) : "now"}`,
            tenure: formatTenure(role.startDate, role.endDate ?? today),
            current: !role.endDate,
          }))}
        />
      </section>

      <Container className="fd-work-chronology mt-section">
        <Chronology
          roles={experience}
          today={today}
          hrefFor={(role) => `#${role.id}`}
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="notes-heading"
        className="mt-section"
      >
        <h2 id="notes-heading" className="fd-runs-title">
          <span className="label">Run sheet</span>
          Every run, newest first
        </h2>
        <ol className="fd-runs">
          {experience.map((role, i) => (
            <li key={role.id} id={role.id} className="fd-run">
              <p aria-hidden className="fd-run-edge">
                <span>Run {pad2(experience.length - i)}</span>
                <span>{role.endDate ? "Exposed" : "Exposing"}</span>
              </p>
              <div className="fd-run-meta">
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
              <div className="fd-run-body">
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
