import type { Metadata } from "next";
import Link from "next/link";
import { MobileFrame } from "@/flavors/equipoise/components/mobile/mobile-frame";
import { Page } from "@/flavors/equipoise/components/site/page";
import { ExternalLink } from "@/flavors/equipoise/components/ui/external-link";
import { linkClass } from "@/flavors/equipoise/components/ui/link-class";
import { RichText } from "@/flavors/equipoise/components/ui/rich-text";
import { capital, plural } from "@/flavors/equipoise/lib/collection";
import { elementItem } from "@/flavors/equipoise/lib/mobile/board";
import { roleSources } from "@/flavors/equipoise/lib/mobile/roles";
import { hangRegister } from "@/flavors/equipoise/lib/register";
import { cssVars } from "@/flavors/equipoise/lib/utils";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure, monthIndex } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const pct = (n: number) => `${n.toFixed(2)}%`;

/** The register's frame: square on phones, a little wide beside the heading. */
const REGISTER_FRAMES = [1, 1.3];

/**
 * The hung register: every role on one cascade, newest at the top. Each
 * arm carries a role at one end and all the roles before it at the other,
 * balanced by months (lib/register.ts), so the drawing is the career's
 * weight. On wide screens the roles hang either side of a zigzag; on
 * narrow ones the arms fold up and every role hangs from one wire. Touch a role and it swings.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const now = monthIndex(today);
  const months = experience.map((role) => {
    const end = role.endDate ? monthIndex(role.endDate) : now;
    return Math.max(1, end - monthIndex(role.startDate) + 1);
  });
  const wide = hangRegister(months, {
    sides: "alternate",
    start: 50,
    reach: 42,
  });
  const first = experience.at(-1);
  // The register hung as a mobile too: one sheet a role, oldest first.
  const sources = roleSources(
    experience,
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`
  );
  const sheetOf = new Map(sources.map((source, n) => [source.slug, n]));
  const current = experience.filter((role) => !role.endDate).length;

  return (
    <Page>
      <div className="mx-auto max-w-[96rem] px-gutter">
        <header className="grid gap-x-12 gap-y-6 pt-[clamp(2rem,1.5rem+2.5vw,4.5rem)] lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
          <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1">
            <p className="label">Chronology · the hung register</p>
            <h1 className="mt-5 text-title">Experience</h1>
          </div>
          <div className="lg:col-span-5 lg:col-start-1 lg:row-start-2">
            <p className="max-w-[40ch] text-lead text-soft">
              {page.description}
            </p>
            <p className="mt-4 max-w-[46ch] caption text-soft">
              {capital(plural(experience.length, "role"))}
              {first ? ` since ${formatMonthYear(first.startDate)}` : ""}
              {current > 0
                ? `, ${plural(current, "still running", "still running")}`
                : ""}
              . Each arm balances one role against every role before it, weighed
              in months.
            </p>
          </div>
          {experience.length > 0 ? (
            <figure className="min-w-0 max-lg:-mx-gutter lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
              <MobileFrame
                sources={sources}
                route="work"
                aspects={REGISTER_FRAMES}
                className="eq-register-frame"
              />
              <figcaption className="mt-3 max-w-[60ch] text-sm text-soft max-lg:px-gutter">
                <span className="caption text-ink">
                  The same career, hung in steel.
                </span>{" "}
                One sheet a role, its area its length; red while it runs, blue
                full-time, yellow part-time, contract or freelance. Push one, or
                choose one to find its card below.
              </figcaption>
            </figure>
          ) : null}
        </header>

        {experience.length === 0 ? (
          <p className="mt-16 caption text-lead text-soft">
            No roles on record yet. The hook is up.
          </p>
        ) : (
          <ol
            aria-label="Every role, newest first"
            className="eq-register mt-12"
          >
            {experience.map((role, i) => {
              const w = wide[i];
              if (!w) return null;
              const last = i === experience.length - 1;
              const sheet = sheetOf.get(role.id);
              return (
                <li
                  key={role.id}
                  id={role.id}
                  data-scene-item={
                    sheet === undefined ? undefined : elementItem(sheet)
                  }
                  data-side={w.side < 0 ? "left" : "right"}
                  data-last={last ? "" : undefined}
                  className="eq-hung scroll-mt-8"
                  style={cssVars({
                    "--p": pct(w.pivot),
                    "--r": pct(w.role),
                    "--n": pct(w.rest),
                  })}
                >
                  <span aria-hidden className="eq-hung-in" />
                  <span aria-hidden className="eq-hung-arm" />
                  <span aria-hidden className="eq-hung-pivot" />
                  <span aria-hidden className="eq-hung-drop" />
                  <span aria-hidden className="eq-hung-rest" />
                  <article
                    aria-labelledby={`${role.id}-name`}
                    className="eq-hung-card eq-paper"
                    data-running={role.endDate ? undefined : ""}
                  >
                    <p className="label">
                      {formatMonthYear(role.startDate)} to{" "}
                      {role.endDate ? formatMonthYear(role.endDate) : "now"} ·{" "}
                      {formatTenure(role.startDate, role.endDate ?? today)}
                      {role.endDate ? null : (
                        <span className="text-red"> · Current</span>
                      )}
                    </p>
                    <h2
                      id={`${role.id}-name`}
                      className="mt-2 text-[clamp(1.625rem,1.2rem+1.4vw,2.5rem)] leading-[1] font-semibold tracking-[-0.03em]"
                    >
                      {role.company}
                    </h2>
                    <p className="mt-2 font-medium">{role.title}</p>
                    <p className="mt-1 text-sm text-soft">
                      {role.employmentNote ??
                        employmentLabels[role.employmentType]}
                      {" · "}
                      {role.remote ? `Remote, ${role.location}` : role.location}
                    </p>
                    {role.note ? (
                      <p className="mt-4 text-lead leading-snug font-medium tracking-[-0.01em]">
                        {role.note}
                      </p>
                    ) : null}
                    <RichText
                      value={role.body}
                      className="mt-3 text-sm text-soft"
                    />
                    {role.highlights.length > 0 ? (
                      <ul className="mt-4 grid gap-2 text-sm">
                        {role.highlights.map((highlight) => (
                          <li
                            key={highlight}
                            className="grid grid-cols-[1rem_minmax(0,1fr)] gap-2 leading-snug"
                          >
                            <span
                              aria-hidden
                              className="mt-[0.45em] size-1.5 rounded-full bg-ink"
                            />
                            {highlight}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {role.continuedFrom ||
                    role.continuedInto ||
                    role.endNote ? (
                      <p className="mt-4 text-sm text-soft">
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
                        {role.endNote ? `Ended: ${role.endNote}` : null}
                      </p>
                    ) : null}
                    {role.companyUrl ? (
                      <p className="mt-2">
                        <ExternalLink
                          href={role.companyUrl}
                          className="inline-flex min-h-11 items-center text-sm font-medium"
                        >
                          {role.company}
                        </ExternalLink>
                      </p>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-12 text-soft">
          Skills and education are pinned on the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            studio wall
          </Link>
          ; the same career, on one sheet, is the{" "}
          <Link href="/resume" className={`text-ink ${linkClass}`}>
            resume
          </Link>
          .
        </p>
      </div>
    </Page>
  );
}
