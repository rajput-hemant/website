import type { Metadata } from "next";
import Link from "next/link";
import { bendsFor, ConePack } from "@/flavors/kiln/components/log/cone-pack";
import { Page } from "@/flavors/kiln/components/site/page";
import { ExternalLink } from "@/flavors/kiln/components/ui/external-link";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import { RichText } from "@/flavors/kiln/components/ui/rich-text";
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

/**
 * The kiln log, kept as a ledger: one ruled line per firing (a role),
 * newest first, with the date it was set and drawn, its witness cones
 * (bent over once a firing is done, bending with the months while it is
 * still in the kiln) and the potter's notes folded under each line.
 */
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
      <div className="mx-auto grid w-full max-w-[84rem] gap-x-12 gap-y-6 px-gutter pt-[clamp(1.5rem,0.8rem+2vw,3rem)] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="label">
            Kiln Book <span aria-hidden>·</span> experience, kept as the kiln
            log
          </p>
          <h1 className="mt-3 -ml-[0.04em] text-title">
            The kiln <em>log</em>
          </h1>
          <p className="mt-4 max-w-[46ch] text-soft">
            Where I have worked and what I built there, newest first, one firing
            to a line. Each has its cone pack: down once it is done, still
            bending while it is in the kiln. Open a line for the notes.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-x-8 border-t border-line-strong pt-3 lg:border-0 lg:pt-0">
          <div>
            <dt className="label">Firings</dt>
            <dd className="font-display text-[2rem] leading-tight figures">
              {firings.length}
            </dd>
          </div>
          <div>
            <dt className="label">Months</dt>
            <dd className="font-display text-[2rem] leading-tight figures">
              {months}
            </dd>
          </div>
          {first ? (
            <div>
              <dt className="label">First set</dt>
              <dd className="font-display text-[2rem] leading-tight">
                {first.role.startDate.slice(0, 4)}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>

      <section
        aria-labelledby="ledger-heading"
        className="mx-auto mt-10 w-full max-w-[84rem] px-gutter"
      >
        <h2 id="ledger-heading" className="sr-only">
          Firings, newest first
        </h2>
        <div className="ledger">
          <div
            aria-hidden
            className="hidden grid-cols-[4.25rem_7rem_minmax(0,1fr)_12rem_2rem] gap-x-5 px-0 py-3 md:grid"
          >
            <span className="pl-4 label">No.</span>
            <span className="label">Cones</span>
            <span className="label">Ware and kiln</span>
            <span className="label">Set, drawn</span>
            <span />
          </div>
          <ol>
            {firings.map(({ role, n, tenure, current, start, end }) => (
              <li key={role.id} id={role.id} className="scroll-mt-8">
                <details className="ledger-row" open={current}>
                  <summary className="grid grid-cols-[4.25rem_minmax(0,1fr)_2rem] items-center gap-x-5 py-4 pr-4 md:grid-cols-[4.25rem_7rem_minmax(0,1fr)_12rem_2rem]">
                    <span className="pl-4 folio text-[1.75rem] text-faint">
                      {pad2(n)}
                    </span>
                    <ConePack
                      bends={bendsFor(end - start + 1, !current)}
                      className="hidden h-auto w-[6.5rem] md:block"
                    />
                    <span className="min-w-0">
                      <span className="block font-display text-[clamp(1.5rem,1.2rem+1vw,2.125rem)] leading-tight font-semibold">
                        {role.company}
                      </span>
                      <span className="block text-soft">{role.title}</span>
                    </span>
                    <span className="col-start-2 text-sm figures md:col-start-auto">
                      <span className="hand block text-[1.25rem] text-ink">
                        {formatMonthYear(role.startDate)}
                        {" to "}
                        {role.endDate ? formatMonthYear(role.endDate) : "now"}
                      </span>
                      {current ? (
                        <b className="label text-accent">
                          In the kiln, {tenure}
                        </b>
                      ) : (
                        <span className="label">Drawn, {tenure}</span>
                      )}
                    </span>
                    <span
                      aria-hidden
                      className="ledger-turn col-start-3 row-start-1 justify-self-end text-xl text-faint md:col-start-5"
                    >
                      ›
                    </span>
                  </summary>
                  <div className="grid gap-x-10 gap-y-4 pr-4 pb-8 pl-4 md:grid-cols-[4.25rem_minmax(0,1fr)_minmax(0,1.1fr)] md:pl-0">
                    <span aria-hidden className="hidden md:block" />
                    <div className="min-w-0">
                      {role.note ? (
                        <p className="hand text-[clamp(1.375rem,1.1rem+0.8vw,1.75rem)] leading-snug">
                          {role.note}
                        </p>
                      ) : null}
                      <dl className="mt-4 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                        <dt className="label">Terms</dt>
                        <dd>
                          {role.employmentNote ??
                            employmentLabels[role.employmentType]}
                        </dd>
                        <dt className="label">Where</dt>
                        <dd>
                          {role.remote
                            ? `Remote, ${role.location}`
                            : role.location}
                        </dd>
                      </dl>
                      {role.companyUrl ? (
                        <p className="mt-3">
                          <ExternalLink
                            href={role.companyUrl}
                            className="inline-flex min-h-11 items-center text-sm font-medium"
                          >
                            {role.company}
                          </ExternalLink>
                        </p>
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <RichText value={role.body} className="text-soft" />
                      {role.highlights.length > 0 ? (
                        <ul className="mt-4 grid gap-2">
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
                        <p className="mt-4 text-sm text-soft">
                          {role.continuedFrom ? (
                            <>
                              Carried over from{" "}
                              <a
                                href={`#${role.continuedFrom.id}`}
                                className={`text-ink ${linkClass}`}
                              >
                                {role.continuedFrom.company}
                              </a>
                              {role.continuedFrom.note
                                ? `. ${role.continuedFrom.note}`
                                : ""}
                              {role.continuedFrom.note?.endsWith(".")
                                ? " "
                                : ". "}
                            </>
                          ) : null}
                          {role.continuedInto ? (
                            <>
                              Carried into{" "}
                              <a
                                href={`#${role.continuedInto.id}`}
                                className={`text-ink ${linkClass}`}
                              >
                                {role.continuedInto.company}
                              </a>
                              {role.continuedInto.note
                                ? `. ${role.continuedInto.note}`
                                : ""}
                              {role.continuedInto.note?.endsWith(".")
                                ? ""
                                : "."}
                            </>
                          ) : null}
                        </p>
                      ) : null}
                      {role.endNote ? (
                        <p className="mt-2 text-sm text-soft">
                          Drawn: {role.endNote}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-6 text-soft">
          The same years as one firing curve are in{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            the studio
          </Link>
          , with the training and the materials.
        </p>
      </section>
    </Page>
  );
}
