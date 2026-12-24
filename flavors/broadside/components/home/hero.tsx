import Link from "next/link";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { KineticHeading } from "@/flavors/broadside/components/type/kinetic-heading";
import { buttonClass } from "@/flavors/broadside/components/ui/button";
import { RichText } from "@/flavors/broadside/components/ui/rich-text";
import { COVER, type Plate } from "@/flavors/broadside/lib/plates";
import { cssVars, fitChars } from "@/flavors/broadside/lib/utils";

import type { Profile } from "@/lib/data/types";

export type Fact = { figure: string; label: string };

/**
 * The name, set as large as the left column and the sheet allow, widening
 * under the pointer; the headline and a few words beneath; two calls; and the
 * facts that fit in three figures. `--chars` sizes the name to its longest
 * line, so any name fits. Beside the surname (under the name on a phone)
 * the whole run of plates lies dealt open, the cover's object: pointing at
 * a plate or tapping it lifts it out, and the caption under the fan names
 * it with a link to its sheet (components/run/run-layer.tsx).
 */
export function Hero({
  profile,
  facts,
  plates,
}: {
  profile: Profile;
  facts: readonly Fact[];
  /** Every plate of the edition: the stack dealt beside the name. */
  plates: readonly Plate[];
}) {
  const [first = "", ...rest] = profile.name.split(" ");
  const last = rest.join(" ");
  // The surname is set in the serif italic, which runs narrower.
  const chars = Math.max(fitChars(first, 5), fitChars(last, 5, 0.72));
  return (
    <section
      aria-labelledby="name"
      className="relative pt-6 md:grid md:grid-cols-[minmax(0,1fr)_33%] lg:grid-cols-[minmax(0,1fr)_44%] lg:pt-10"
    >
      <p className="flex flex-wrap items-center gap-x-5 gap-y-1 meta md:col-span-2">
        <span>Nº 00 / Cover</span>
        <span>{profile.location}</span>
        {profile.availability ? (
          <span className="inline-flex items-center gap-2 text-ink">
            <span
              aria-hidden
              className="size-2 rounded-full bg-signal shadow-[0_0_0_1px_var(--color-line-strong)]"
            />
            {profile.availability}
          </span>
        ) : null}
      </p>
      <KineticHeading
        id="name"
        lines={[
          { text: first },
          ...(last
            ? [
                {
                  text: last,
                  className:
                    "serif -mt-[0.04em] pl-[0.08em] tracking-[-0.03em]",
                },
              ]
            : []),
        ]}
        style={cssVars({ "--chars": String(chars) })}
        className="scroll-narrow relative z-20 mt-6 text-[length:min(var(--text-name),calc(var(--span)/(var(--chars)*0.64)))] leading-[0.84] [--span:92vw] md:z-0 md:col-[1/-1] md:row-[2] lg:mt-9"
      />
      {/*
       * The run in hand: every plate, squared up and dealt open on arrival,
       * beside the surname from md up and under the name on a phone. Drawn,
       * so it is there at first paint; the run layer makes it answer: point
       * or tap to lift a plate, and the caption names it and links to it.
       * From md up it shares the name's grid row, in the right column and
       * set on the row's foot, so the row grows if the fan and its caption
       * ever stand taller than the name and nothing below is covered. The
       * box is 3:2, as About's, so the poster's perspective keeps the
       * drawing inside it (a wider box throws the fan past its foot); its
       * top is the room a lifted plate rises into. The caption (two lines
       * kept, so a long title moves nothing) sits under it. Above the
       * name's box (z-30), so the fan, not the heading, takes the pointer;
       * from md up the name drops under the scene's canvas too, so the
       * paper lies over the type where the fan reaches into it.
       */}
      <div
        data-run
        data-print="hide"
        className="hero-run relative mt-6 md:z-30 md:col-[2] md:row-[2] md:mt-0 md:-mb-3 md:self-end lg:-mb-6"
      >
        <p id="run-keys" hidden>
          The arrow keys lift each plate in turn; Enter opens its sheet.
        </p>
        <div
          data-run-fan
          aria-describedby="run-keys"
          className="hero-stack relative mx-auto aspect-[3/2] w-full max-w-[26rem] md:mr-0 md:w-[88%] md:max-w-none lg:w-full"
        >
          {/* Drawn first; while the fan is on screen the session's canvas
              is lent here and the run is the live stack of paper. */}
          <SceneSlot
            route="cover"
            lit={COVER}
            plates={plates}
            holder="cover"
            className="size-full"
          />
        </div>
        <p
          data-run-caption
          data-idle="Point at a plate, or tap it, to lift it out."
          data-tail="."
          aria-live="polite"
          className="run-caption mt-1 min-h-11 py-3 text-center meta text-soft md:h-8 md:min-h-0 md:py-0 md:text-right"
        >
          Point at a plate, or tap it, to lift it out.
        </p>
      </div>
      <div className="mt-10 grid gap-x-10 gap-y-6 md:col-span-2 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:mt-14">
        <p className="max-w-[20ch] text-[clamp(1.5rem,1.1rem+1.3vw,2.25rem)] leading-[1.08] font-semibold tracking-[-0.02em]">
          {profile.headline.replace(/\.?$/, ".")}
        </p>
        <div>
          <RichText value={profile.bio} className="max-w-[44ch] text-soft" />
          <p className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#work"
              data-magnetic
              className={buttonClass({ variant: "signal" })}
            >
              Selected work <span aria-hidden>↓</span>
            </a>
            <Link
              href="/ask"
              data-magnetic
              className={buttonClass({ variant: "outline" })}
            >
              Ask a question
            </Link>
          </p>
        </div>
      </div>
      <dl className="mt-12 grid grid-cols-3 gap-x-4 border-t-2 border-ink pt-4 md:col-span-2 lg:mt-16">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dd className="figure text-[clamp(2.25rem,1.2rem+3.4vw,4.5rem)] leading-none tracking-[-0.04em]">
              {fact.figure}
            </dd>
            <dt className="mt-2 meta">{fact.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}
