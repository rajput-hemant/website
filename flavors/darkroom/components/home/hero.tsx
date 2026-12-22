import Link from "next/link";
import { buttonClass } from "@/flavors/darkroom/components/ui/button";
import { RichText } from "@/flavors/darkroom/components/ui/rich-text";
import { ROLL, STOCK, type RollStrip } from "@/flavors/darkroom/lib/roll";

import type { Experience, Profile } from "@/lib/data/types";
import { formatMonthYear } from "@/lib/format";

/**
 * The first view, written along the top of the bench like the label on a
 * box of paper: the name across the full width, then the line, the note and
 * the ways in, then the leader of the roll with its real dates. The tray is
 * not up here; it is the first bath of the sink below.
 */
export function Hero({
  profile,
  current,
  stack,
  strip,
}: {
  profile: Profile;
  current: Experience | undefined;
  stack: readonly string[];
  strip: RollStrip;
}) {
  return (
    <section aria-labelledby="name" className="develop-in">
      <div className="mx-auto max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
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
        <h1
          id="name"
          className="mt-4 -ml-[0.05em] text-name tracking-[-0.052em] text-balance"
        >
          {profile.name}
        </h1>
        <div className="mt-[clamp(1.5rem,1rem+1.6vw,2.75rem)] grid gap-x-10 gap-y-6 border-t border-line-strong pt-6 md:grid-cols-2 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)]">
          <p className="max-w-[26ch] text-[clamp(1.4375rem,1.2rem+0.6vw,1.75rem)] leading-[1.22] font-medium tracking-[-0.018em]">
            {profile.headline.replace(/\.?$/, ".")}
          </p>
          <RichText
            value={profile.bio}
            className="max-w-[44ch] text-[1.0625rem] text-soft"
          />
          <div className="grid content-start gap-5 md:col-span-2 lg:col-span-1">
            <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
              <a
                href="#sink"
                className={buttonClass({ className: "group/cta" })}
              >
                Into the darkroom
                <span
                  aria-hidden
                  className="h-2.5 w-[18px] bg-[linear-gradient(90deg,currentColor_0_3px,transparent_3px_5px,currentColor_5px_8px,transparent_8px_10px,currentColor_10px_18px)] opacity-80"
                />
              </a>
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
