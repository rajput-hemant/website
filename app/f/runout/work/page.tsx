import type { Metadata } from "next";
import Link from "next/link";
import { Disc } from "@/flavors/runout/components/discography/disc";
import { SinglesTurn } from "@/flavors/runout/components/singles/singles-turn";
import { Page } from "@/flavors/runout/components/site/page";
import { ExternalLink } from "@/flavors/runout/components/ui/external-link";
import { linkClass } from "@/flavors/runout/components/ui/link-class";
import { RichText } from "@/flavors/runout/components/ui/rich-text";
import { toneOf } from "@/flavors/runout/lib/art";
import { roleYears, yearsSpan } from "@/flavors/runout/lib/release";
import { cssVars } from "@/flavors/runout/lib/utils";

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
 * The singles: every role is a seven-inch in a die-cut paper sleeve, its
 * record (one band a calendar year) showing through the hole. The box at
 * the top holds them all, newest first; each single below carries the role
 * on its A-side and the highlights on its B-side, with the dates and terms
 * as the sleeve's small print. Every single can be turned over: its disc
 * comes out of the sleeve and flips to a B-side cut one band per
 * highlight, or, for a role with none, one band per line of small print,
 * which its B-side then carries.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const roles = experience.map((role, i) => ({
    role,
    n: experience.length - i,
    tone: toneOf(i + 1),
    tenure: formatTenure(role.startDate, role.endDate ?? today),
    ...roleYears(role, today),
  }));
  const first = roles.at(-1);
  const last = roles[0];

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <header className="singles-head">
          <p className="mono">
            <span className="text-ink">7&Prime; series</span> · {roles.length}{" "}
            {roles.length === 1 ? "single" : "singles"}
            {first && last
              ? ` · ${yearsSpan(first.from, last.current ? null : last.to)}`
              : null}
          </p>
          <h1 className="text-title">Singles</h1>
          <p className="max-w-[40ch] text-soft">{page.description}</p>
        </header>

        <nav aria-label="The singles box" className="singles-box">
          {/* The box's columns come from the count, not from how many
              singles have arrived: a first paint mid-stream lays out the
              same columns, so nothing shifts as the rest stream in. */}
          <ol style={cssVars({ "--count": String(roles.length) })}>
            {roles.map(({ role, n, tone, from, to, current }) => (
              <li key={role.id}>
                <a href={`#${role.id}`} className="box-single">
                  <span
                    aria-hidden
                    className="seven"
                    style={cssVars({
                      "--paper": tone.ground,
                      "--paper-ink": tone.ink,
                    })}
                  >
                    <Disc
                      id={role.id}
                      from={from}
                      to={to}
                      current={current}
                      className="seven-disc"
                    />
                    <span className="seven-hole" />
                  </span>
                  <span className="mono">
                    <span className="text-ink">
                      {String(n).padStart(2, "0")}
                    </span>{" "}
                    {yearsSpan(from, current ? null : to)}
                  </span>
                  <span className="block text-sm">{role.company}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <ol className="singles">
          {roles.map(({ role, n, tone, tenure, from, to, current }) => {
            const smallPrint = [
              {
                label: "Dates",
                value: `${formatMonthYear(role.startDate)} to ${role.endDate ? formatMonthYear(role.endDate) : "now"}`,
              },
              { label: "Length", value: tenure },
              {
                label: "Terms",
                value:
                  role.employmentNote ?? employmentLabels[role.employmentType],
              },
              {
                label: "Recorded at",
                value: role.remote ? `Remote, ${role.location}` : role.location,
              },
            ];
            const hasHighlights = role.highlights.length > 0;
            // The B-side: the highlights, one band each; a role without
            // any carries its small print there instead.
            const bSide = hasHighlights
              ? role.highlights
              : smallPrint.map((item) => item.value);
            const printList = (
              <dl className="single-print">
                {smallPrint.map((item) => (
                  <div key={item.label}>
                    <dt className="mono">{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            );
            return (
              <li key={role.id} id={role.id} className="single">
                <div className="single-sleeve">
                  <div
                    aria-hidden
                    className="seven seven-large"
                    style={cssVars({
                      "--paper": tone.ground,
                      "--paper-ink": tone.ink,
                    })}
                  >
                    <span className="seven-flip">
                      <Disc
                        id={role.id}
                        from={from}
                        to={to}
                        current={current}
                        className="seven-disc"
                      />
                      <Disc
                        id={role.id}
                        from={from}
                        to={to}
                        current={current}
                        names={bSide}
                        className="seven-disc seven-disc-b"
                      />
                    </span>
                    <span className="seven-hole" />
                    <span className="seven-print">
                      <span>{role.company}</span>
                      <span className="mono">
                        7&Prime; · {String(n).padStart(2, "0")}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="single-turn mono"
                    data-turn
                    data-print="hide"
                    aria-pressed="false"
                  >
                    <span aria-hidden className="single-turn-mark" />
                    Turn over
                  </button>
                </div>

                <div className="single-sides">
                  {/* The heading and the A-side, kept together on paper. */}
                  <div className="single-a">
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

                    <div className="single-side" data-face="A">
                      <p className="single-side-mark mono">A</p>
                      <div className="min-w-0">
                        <h3 className="text-lead">{role.title}</h3>
                        {role.note ? (
                          <p className="mt-3 text-[clamp(1.125rem,1rem+0.5vw,1.375rem)] leading-snug font-light">
                            {role.note}
                          </p>
                        ) : null}
                        <RichText
                          value={role.body}
                          className="mt-3 text-soft"
                        />
                      </div>
                    </div>
                  </div>

                  {hasHighlights ? (
                    <>
                      <div className="single-side" data-face="B">
                        <p className="single-side-mark mono">B</p>
                        <div className="min-w-0">
                          <h3 className="mono">Highlights</h3>
                          <ol className="single-highlights">
                            {role.highlights.map((highlight, i) => (
                              <li key={highlight}>
                                <span aria-hidden className="mono">
                                  B{i + 1}
                                </span>
                                <span>{highlight}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>
                      {printList}
                    </>
                  ) : (
                    <div className="single-side" data-face="B">
                      <p className="single-side-mark mono">B</p>
                      <div className="min-w-0">
                        <h3 className="mono">Small print</h3>
                        {printList}
                      </div>
                    </div>
                  )}

                  {role.companyUrl ||
                  role.continuedFrom ||
                  role.continuedInto ||
                  role.endNote ? (
                    <div className="mt-4 grid gap-1 text-sm text-soft">
                      {role.companyUrl ? (
                        <p>
                          <ExternalLink
                            href={role.companyUrl}
                            className="inline-flex min-h-11 items-center text-ink"
                          >
                            {role.company}
                          </ExternalLink>
                        </p>
                      ) : null}
                      {role.continuedFrom ? (
                        <p>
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
                          .
                        </p>
                      ) : null}
                      {role.continuedInto ? (
                        <p>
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
                        </p>
                      ) : null}
                      {role.endNote ? <p>Ended: {role.endNote}</p> : null}
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>

        <SinglesTurn />

        <p className="mt-10 text-soft">
          Repertoire and training are in the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            liner notes
          </Link>
          ; the same roles, on one sheet, are in the{" "}
          <Link href="/resume" className={`text-ink ${linkClass}`}>
            one-sheet
          </Link>
          .
        </p>
      </div>
    </Page>
  );
}
