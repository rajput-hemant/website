import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/broadside/components/site/page";
import { ExternalLink } from "@/flavors/broadside/components/ui/external-link";
import { linkClass } from "@/flavors/broadside/components/ui/link-class";
import { RichText } from "@/flavors/broadside/components/ui/rich-text";
import { CareerLine } from "@/flavors/broadside/components/work/career-line";
import { SeasonBill } from "@/flavors/broadside/components/work/season-bill";
import { careerLine, roleYears } from "@/flavors/broadside/lib/career";
import { billings } from "@/flavors/broadside/lib/season";
import { cssVars, fitChars, pad2 } from "@/flavors/broadside/lib/utils";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** A printer's ornament between the parts of a bill. */
function Ornament() {
  return (
    <p aria-hidden className="flex items-center justify-center gap-4 py-1">
      <span className="h-px w-16 bg-ink" />
      <span className="text-[0.875rem] text-signal-ink">✦</span>
      <span className="h-px w-16 bg-ink" />
    </p>
  );
}

/**
 * Sheet 02, set as a playbill: every engagement centred down the sheet in
 * mixed type, newest at the head, the company as large as its name allows,
 * the part played in the serif. Each bill is folded to its head (a native
 * disclosure) and unfolds like paper when it is opened, the current one
 * open; the notes are inside. The career line heads the bill as the season
 * at a glance, and a bar unfolds its bill; under it, tonight's bill
 * scrubs the season to any month and names who was playing. Every bill
 * prints unfolded.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const line = careerLine(experience, today);
  const first = experience.at(-1);
  const list = billings(experience, today);
  const lastMonth = line.first + line.months - 1;

  return (
    <Page>
      <div className="mx-auto max-w-[110rem] px-gutter pt-[clamp(1rem,0.5rem+2vw,2.5rem)]">
        <header className="border-y-[6px] border-double border-ink py-6 text-center">
          <p className="meta text-ink">
            Sheet 02 · {pad2(experience.length)} engagements
            {first ? <> · since {formatMonthYear(first.startDate)}</> : null}
          </p>
          <h1 className="mt-4 text-[length:min(12rem,calc((100vw-2*var(--spacing-gutter))/8.2))] leading-[0.82] [font-stretch:130%]">
            Experience
          </h1>
          <p className="mx-auto mt-4 max-w-[46ch] serif text-[clamp(1.25rem,1rem+0.8vw,1.75rem)] leading-snug text-soft">
            {page.description}
          </p>
        </header>

        <section aria-labelledby="season-heading" className="mt-10">
          <h2 id="season-heading" className="mb-4 text-center meta text-ink">
            The season, {line.firstYear} to now · {line.years}+ years
          </h2>
          <CareerLine line={line} />
          <SeasonBill
            list={list}
            first={line.first}
            months={line.months}
            initial={lastMonth}
            lanes={line.lanes}
          />
        </section>

        <ol className="mx-auto mt-[clamp(3rem,2rem+4vw,6rem)] max-w-5xl">
          {experience.map((role, i) => (
            <li
              key={role.id}
              id={role.id}
              className="scroll-mt-24 border-t border-ink py-[clamp(2rem,1.2rem+2.4vw,4rem)] text-center first:border-t-0 first:pt-0"
            >
              {/* Each bill is folded to its head; the reader unfolds it. The current one comes open. */}
              <details data-bill open={i === 0} className="bill group">
                <summary data-cursor="Unfold" className="bill-head">
                  <p className="meta text-ink">
                    Nº {pad2(experience.length - i)} · {roleYears(role)}
                    {role.endDate === undefined ? (
                      <b className="ml-3 bg-signal px-2 py-0.5 font-semibold text-on-signal">
                        Now playing
                      </b>
                    ) : null}
                  </p>
                  <h2
                    className="mt-4 text-[length:min(9rem,calc((min(100vw,64rem)-2*var(--spacing-gutter))/(var(--chars)*0.86)))] leading-[0.86] [overflow-wrap:anywhere] [font-stretch:122%]"
                    style={cssVars({
                      "--chars": String(fitChars(role.company, 5)),
                    })}
                  >
                    {role.company}
                  </h2>
                  <p className="mt-3 serif text-[clamp(1.5rem,1.1rem+1.2vw,2.5rem)] leading-tight">
                    {role.title}
                  </p>
                  <p className="mt-4 meta">
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"} ·{" "}
                    {formatTenure(role.startDate, role.endDate ?? today)} ·{" "}
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}{" "}
                    · {role.remote ? `Remote, ${role.location}` : role.location}
                  </p>
                  <span className="bill-fold mt-5 meta text-ink">
                    <span aria-hidden className="bill-fold-mark" />
                    <span className="group-open:hidden">Unfold the bill</span>
                    <span className="hidden group-open:inline">
                      Fold it away
                    </span>
                  </span>
                </summary>
                <div className="bill-body">
                  <div className="mt-6">
                    <Ornament />
                  </div>
                  {role.note ? (
                    <p className="mx-auto mt-6 max-w-[34ch] text-[clamp(1.25rem,1rem+0.8vw,1.75rem)] leading-[1.2] font-semibold tracking-[-0.015em]">
                      {role.note}
                    </p>
                  ) : null}
                  <RichText
                    value={role.body}
                    className="mx-auto mt-6 max-w-[62ch] text-left text-soft [&_p+p]:mt-4"
                  />
                  {role.highlights.length > 0 ? (
                    <ul className="mx-auto mt-6 flex max-w-[62ch] flex-wrap justify-center gap-x-1 gap-y-2 font-display text-[1.0625rem] font-bold [font-stretch:90%]">
                      {role.highlights.map((highlight, h) => (
                        <li key={highlight} className="flex items-center gap-1">
                          {h > 0 ? (
                            <span
                              aria-hidden
                              className="px-1.5 text-signal-ink"
                            >
                              ✦
                            </span>
                          ) : null}
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {role.continuedFrom || role.continuedInto || role.endNote ? (
                    <p className="mx-auto mt-6 max-w-[62ch] text-sm text-soft">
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
                  {role.companyUrl ? (
                    <p className="mt-4">
                      <ExternalLink
                        href={role.companyUrl}
                        className="inline-flex min-h-11 items-center meta text-ink"
                      >
                        {role.company}
                      </ExternalLink>
                    </p>
                  ) : null}
                </div>
              </details>
            </li>
          ))}
        </ol>
        <p className="border-t-[6px] border-double border-ink pt-4 text-center text-soft">
          Skills and schooling are in the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            classifieds on sheet 04
          </Link>
          .
        </p>
      </div>
    </Page>
  );
}
