import Link from "next/link";
import { buttonClass } from "@/flavors/darkroom/components/ui/button";
import { RichText } from "@/flavors/darkroom/components/ui/rich-text";
import { ROLL, STOCK, type RollStrip } from "@/flavors/darkroom/lib/roll";

import type { Experience, Profile } from "@/lib/data/types";
import { formatMonthYear } from "@/lib/format";

/**
 * The bench label: the edge line, the name and the line beside it, kept
 * short so the sink (and its live tray) is in the first view. The tray is
 * never in a column beside the name; it is the first bath, below.
 */
export function Hero({
  profile,
  stack,
}: {
  profile: Profile;
  stack: readonly string[];
}) {
  return (
    <section aria-labelledby="name" className="develop-in">
      <div className="mx-auto max-w-[96rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.25rem)]">
        <p className="flex flex-wrap gap-x-3 gap-y-1.5 edge">
          <span>Roll {ROLL}</span>
          <span aria-hidden className="opacity-50">
            /
          </span>
          <span>{profile.location}, remote</span>
          {stack.length > 0 ? (
            <>
              <span aria-hidden className="opacity-50">
                /
              </span>
              <span>{stack.join(", ")}</span>
            </>
          ) : null}
        </p>
        <div className="mt-3 grid gap-x-10 gap-y-3 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end">
          <h1
            id="name"
            className="-ml-[0.05em] text-[clamp(3.25rem,0.8rem+7.4vw,7.25rem)] leading-[0.86] font-bold tracking-[-0.052em] text-balance"
          >
            {profile.name}
          </h1>
          <p className="max-w-[29rem] text-[clamp(1.3125rem,1.1rem+0.6vw,1.625rem)] leading-[1.22] font-medium tracking-[-0.018em] lg:pb-2">
            {profile.headline.replace(/\.?$/, ".")}
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * What is written on the bench after the sink: the note, the ways in and
 * the role on the drying line, then the leader of the roll with its real
 * dates.
 */
export function BenchNote({
  profile,
  current,
  strip,
}: {
  profile: Profile;
  current: Experience | undefined;
  strip: RollStrip;
}) {
  return (
    <section aria-label="About the bench" className="mt-section">
      <div className="mx-auto grid max-w-[96rem] gap-x-10 gap-y-6 px-gutter md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <RichText
          value={profile.bio}
          className="max-w-[52ch] text-lead text-soft"
        />
        <div className="grid content-start gap-5">
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link
              href="/projects"
              className={buttonClass({ className: "group/cta" })}
            >
              Onto the light table
              <span
                aria-hidden
                className="h-2.5 w-[18px] bg-[linear-gradient(90deg,currentColor_0_3px,transparent_3px_5px,currentColor_5px_8px,transparent_8px_10px,currentColor_10px_18px)] opacity-80"
              />
            </Link>
            <Link
              href="/ask"
              className="inline-flex min-h-11 items-center border-b border-line-strong font-semibold transition-colors duration-(--duration-ui) fine:hover:border-grease"
            >
              Ask a question
            </Link>
          </div>
          {current ? (
            <p className="grid gap-1.5 border-t border-line pt-3.5 edge">
              On the drying line
              <b className="font-sans text-[0.9375rem] leading-snug font-medium tracking-normal text-ink normal-case">
                {current.title} at {current.company}, since{" "}
                {formatMonthYear(current.startDate)}
              </b>
            </p>
          ) : null}
        </div>
      </div>
      <p className="perfs relative mt-[clamp(2rem,1.5rem+2vw,3.5rem)] flex h-16 items-center justify-between gap-7 overflow-hidden px-gutter edge whitespace-nowrap text-edge-ink sm:h-[4.25rem]">
        <span className="max-sm:hidden">{STOCK}</span>
        {strip.marks.map((mark, i) => (
          <span
            key={mark.text}
            className={
              i === 0 ? "" : i === 1 ? "max-md:hidden" : "max-lg:hidden"
            }
          >
            <b aria-hidden className="text-grease">
              ▸
            </b>{" "}
            {mark.year} {mark.text}
          </span>
        ))}
        <span>
          {strip.years} years · {strip.roles} roles · {strip.frames} frames
        </span>
      </p>
    </section>
  );
}
