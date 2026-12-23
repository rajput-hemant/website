import type { Metadata } from "next";
import Link from "next/link";
import { SheetCanvas } from "@/flavors/ebru/components/book/sheet-canvas";
import { Page } from "@/flavors/ebru/components/site/page";
import { ExternalLink } from "@/flavors/ebru/components/ui/external-link";
import { linkClass } from "@/flavors/ebru/components/ui/link-class";
import { RichText } from "@/flavors/ebru/components/ui/rich-text";
import { Chronology } from "@/flavors/ebru/components/work/chronology";
import { LazySwayHand } from "@/flavors/ebru/components/work/lazy-sway-hand";
import { pad2 } from "@/flavors/ebru/lib/collection";
import { encodePull } from "@/flavors/ebru/lib/marbling/board";
import { previewOf } from "@/flavors/ebru/lib/marbling/preview";
import { BAND } from "@/flavors/ebru/lib/marbling/raster";
import {
  patternName,
  sheetFor,
  type SheetSource,
} from "@/flavors/ebru/lib/marbling/sheet";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import type { Experience } from "@/lib/data/types";
import { formatMonthYear, formatTenure, parseIsoDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The families an ended role is pulled in, in turn down the line. */
const ENDED: readonly string[] = ["maintained", "archived", "wip"];

/**
 * A role's own sheet, read like a sample: a running role is combed fine;
 * ended ones take the book's other families in turn down the line (combed
 * going and coming, a plain stone, floated rings), so the line is not one
 * pattern hung eight times. The more a role achieved, the finer the comb.
 */
function sourceFor(role: Experience, i: number): SheetSource {
  return {
    slug: `role-${role.id}`,
    name: role.company,
    status: role.endDate ? (ENDED[i % ENDED.length] ?? "maintained") : "active",
    year: parseIsoDate(role.startDate).year,
    stack: role.highlights.length + 2,
    featured: false,
  };
}

/**
 * Experience as the drying line: the chronology is the line itself, and
 * every role hangs from it newest first, a marbled sheet pegged at its
 * head with the role written on the leaf beneath.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const first = experience.at(-1);
  const current = experience.filter((role) => !role.endDate).length;
  const latest = today.getFullYear();

  return (
    <Page>
      <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
        <header className="grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-end">
          <div>
            <p className="label">The marbler&rsquo;s years</p>
            <h1 className="mt-4 text-title">Experience</h1>
          </div>
          <p className="max-w-[46ch] text-soft">
            {page.description} {experience.length} roles
            {current > 0 ? `, ${current} still running` : ""}
            {first ? `, since ${formatMonthYear(first.startDate)}` : ""}.
          </p>
        </header>

        <section aria-labelledby="line-heading" className="mt-12">
          <h2 id="line-heading" className="label">
            The line, start to end
          </h2>
          <Chronology
            roles={experience}
            today={today}
            hrefFor={(role) => `#${role.id}`}
            className="mt-3"
          />
        </section>

        <div data-eb-line className="mt-section">
          <LazySwayHand />
          <ol aria-label="Every role, newest first" className="eb-line">
            {experience.map((role, i) => {
              const source = sourceFor(role, i);
              const sheet = sheetFor(source, i, latest);
              return (
                <li key={role.id} id={role.id} className="eb-hung">
                  <span aria-hidden className="eb-peg eb-peg-left" />
                  <span aria-hidden className="eb-peg eb-peg-right" />
                  <span aria-hidden className="eb-hung-sheet">
                    <SheetCanvas
                      pull={encodePull({ source, index: i, latest })}
                      crop="band"
                      preview={previewOf(sheet, BAND, 20, 6)}
                      className="absolute inset-0"
                    />
                    <span className="eb-ticket">
                      <span className="eb-ticket-no">No. {pad2(i + 1)}</span>
                      <span className="eb-ticket-name">
                        {patternName(sheet)}
                      </span>
                    </span>
                  </span>
                  <div className="eb-hung-leaf">
                    <p className="label">
                      {formatMonthYear(role.startDate)} to{" "}
                      {role.endDate ? formatMonthYear(role.endDate) : "now"} ·{" "}
                      {formatTenure(role.startDate, role.endDate ?? today)}
                      {role.endDate ? null : (
                        <span className="text-accent"> · Current</span>
                      )}
                    </p>
                    <h2 className="mt-3 text-h2">{role.company}</h2>
                    <p className="mt-1 text-lead">{role.title}</p>
                    <p className="mt-2 text-sm text-soft">
                      {role.employmentNote ??
                        employmentLabels[role.employmentType]}
                      {" · "}
                      {role.remote ? `Remote, ${role.location}` : role.location}
                      {role.companyUrl ? (
                        <>
                          {" · "}
                          <ExternalLink
                            href={role.companyUrl}
                            className="inline-flex min-h-11 items-center"
                          >
                            {role.company}
                          </ExternalLink>
                        </>
                      ) : null}
                    </p>
                    {role.note ? (
                      <p className="mt-5 caption text-lead italic">
                        {role.note}
                      </p>
                    ) : null}
                    <RichText value={role.body} className="mt-4 text-soft" />
                    {role.highlights.length > 0 ? (
                      <ul className="eb-highlights mt-5">
                        {role.highlights.map((highlight) => (
                          <li key={highlight}>{highlight}</li>
                        ))}
                      </ul>
                    ) : null}
                    {role.continuedFrom || role.continuedInto ? (
                      <p className="mt-5 text-sm text-soft">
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
              );
            })}
          </ol>
        </div>
        <p className="mt-10 text-soft">
          Skills and education are in the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            recipe book
          </Link>
          .
        </p>
      </div>
    </Page>
  );
}
