import type { Metadata } from "next";
import Link from "next/link";
import { CardHead } from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";
import { SceneSlot } from "@/flavors/jacquard/components/site/scene-slot";
import { ExternalLink } from "@/flavors/jacquard/components/ui/external-link";
import { RichText } from "@/flavors/jacquard/components/ui/rich-text";
import { LazyThreadReader } from "@/flavors/jacquard/components/work/lazy-thread-reader";
import { ThreadStrip } from "@/flavors/jacquard/components/work/thread-strip";
import { threadWeave } from "@/flavors/jacquard/lib/scene/poses";
import { count, sentence } from "@/flavors/jacquard/lib/text";
import { cn } from "@/flavors/jacquard/lib/utils";
import { loomThreads, yarnClass } from "@/flavors/jacquard/lib/weave";

import { experiencePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = experiencePage;

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Experience read along the weft: the threads stay at the top as the reading
 * head, every role's entry is pinned to its band, and where a team moved the
 * page says so between the two entries, the way the thread carries on.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const loom = loomThreads(experience, new Date());
  const first = experience.at(-1);

  return (
    <Page>
      <LazyThreadReader
        roles={loom.rows.map((row) => ({
          id: row.role.id,
          start: row.start,
          length: row.length,
        }))}
      />
      <CardHead
        card={3}
        kicker="Threads"
        title="Experience"
        lede={`${count(loom.rows.length, "role")} on ${count(loom.threads, "thread")}, newest first. Where a team moved, the thread carries on.`}
        facts={[
          ...(first ? [`First end ${formatMonthYear(first.startDate)}`] : []),
          `Carried on ${count(loom.carries.length, "time")}`,
        ]}
      />

      <div className="sticky top-0 z-20 mt-10 border-y border-rule bg-ground/95 backdrop-blur-[2px] max-lg:static">
        <div className="mx-auto w-full max-w-[90rem] px-gutter py-3">
          <ThreadStrip loom={loom} />
        </div>
      </div>

      <div className="mx-auto mt-4 grid w-full max-w-[90rem] gap-x-14 px-gutter lg:grid-cols-[minmax(0,1fr)_minmax(14rem,18rem)]">
        <ol className="min-w-0">
          {loom.rows.map(({ role, thread, yarn, tenure, current }, i) => {
            const older = loom.rows[i + 1]?.role;
            const carried = !!older && role.continuedFrom?.id === older.id;
            return (
              <li key={role.id} className={yarnClass[yarn]}>
                <article
                  id={role.id}
                  aria-labelledby={`${role.id}-heading`}
                  data-scene-item={`role:${role.id}`}
                  className="grid scroll-mt-40 gap-x-10 gap-y-5 border-t border-rule py-12 md:grid-cols-[11rem_minmax(0,1fr)] print:break-inside-avoid print:py-4"
                >
                  <div className="font-mono text-[0.75rem] leading-relaxed tracking-[0.02em] text-ink-soft">
                    <p className="flex items-center gap-2.5 label">
                      <i
                        aria-hidden
                        className="yarn h-[5px] w-8 rounded-[3px]"
                      />
                      Thread {pad2(thread + 1)}
                    </p>
                    <p className="mt-3 text-ink">
                      {formatMonthYear(role.startDate)} to{" "}
                      {role.endDate ? formatMonthYear(role.endDate) : "now"}
                    </p>
                    <p>{tenure}</p>
                    <p>
                      {role.employmentNote ??
                        employmentLabels[role.employmentType]}
                    </p>
                    <p>
                      {role.remote ? `Remote, ${role.location}` : role.location}
                    </p>
                    {current ? (
                      <p className="mt-2 text-madder">On the loom</p>
                    ) : null}
                    {role.endNote ? (
                      <p className="mt-2">Ended: {role.endNote}</p>
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <h2 id={`${role.id}-heading`} className="text-h2">
                      {role.company}
                    </h2>
                    <p className="mt-2 text-lg font-medium">{role.title}</p>
                    {role.note ? (
                      <p className="mt-5 max-w-[48ch] font-display text-[clamp(1.25rem,1.05rem+0.6vw,1.625rem)] leading-tight">
                        {role.note}
                      </p>
                    ) : null}
                    <RichText
                      value={role.body}
                      className="mt-5 max-w-[64ch] text-[1.0625rem] leading-relaxed"
                    />
                    {role.highlights.length > 0 ? (
                      <ul className="mt-6 grid gap-2.5">
                        {role.highlights.map((highlight) => (
                          <li
                            key={highlight}
                            className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-snug"
                          >
                            <span
                              aria-hidden
                              className="yarn mt-2.5 h-[3px] w-3 rounded-[2px]"
                            />
                            {highlight}
                          </li>
                        ))}
                      </ul>
                    ) : null}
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
                    {role.continuedInto && !carriedInto(loom, i) ? (
                      <p className="mt-4 text-sm text-ink-soft">
                        The thread carries on into{" "}
                        <a
                          href={`#${role.continuedInto.id}`}
                          className="thread-link text-ink"
                        >
                          {role.continuedInto.company}
                        </a>
                        .{sentence(role.continuedInto.note)}
                      </p>
                    ) : null}
                  </div>
                </article>
                {role.continuedFrom ? (
                  <p
                    className={cn(
                      "carry grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-4 py-4 text-sm text-ink-soft md:grid-cols-[11rem_minmax(0,1fr)] md:gap-10 print:break-before-avoid",
                      !carried && "border-t border-rule"
                    )}
                  >
                    <svg
                      aria-hidden
                      viewBox="0 0 48 24"
                      className="h-6 w-12 justify-self-end overflow-visible"
                    >
                      <path
                        d="M2 22C18 22 30 2 46 2"
                        className="fill-none stroke-(--y)"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>
                      The thread carries on from{" "}
                      <a
                        href={`#${role.continuedFrom.id}`}
                        className="thread-link text-ink"
                      >
                        {role.continuedFrom.company}
                      </a>{" "}
                      into {role.company}.{sentence(role.continuedFrom.note)}
                    </span>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
        <aside
          aria-label="The cloth on the loom"
          className="mt-12 lg:sticky lg:top-44 lg:self-start"
        >
          <SceneSlot
            route="work"
            weave={threadWeave(loom)}
            caption="The roles woven across the months, one band per role in its thread's yarn. The role you are reading stays lit."
            className="w-full max-w-[16rem] lg:max-w-none"
          />
          <p data-print="hide" className="mt-6 text-sm text-ink-soft">
            Skills and education are in the{" "}
            <Link href="/about" className="thread-link text-ink">
              threading draft
            </Link>
            .
          </p>
        </aside>
      </div>
    </Page>
  );
}

/** Whether the role's continuation is the entry right above it, already told there. */
function carriedInto(loom: ReturnType<typeof loomThreads>, i: number) {
  const role = loom.rows[i]?.role;
  const newer = loom.rows[i - 1]?.role;
  return !!role && !!newer && role.continuedInto?.id === newer.id;
}
