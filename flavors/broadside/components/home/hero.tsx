import Link from "next/link";
import { StackPoster } from "@/flavors/broadside/components/site/scene-poster";
import { KineticHeading } from "@/flavors/broadside/components/type/kinetic-heading";
import { buttonClass } from "@/flavors/broadside/components/ui/button";
import { RichText } from "@/flavors/broadside/components/ui/rich-text";
import type { Plate } from "@/flavors/broadside/lib/plates";
import { cssVars, fitChars } from "@/flavors/broadside/lib/utils";

import type { Profile } from "@/lib/data/types";

export type Fact = { figure: string; label: string };

/**
 * The name, set as large as the left column and the sheet allow, widening
 * under the pointer; the headline and a few words beneath; two calls; and the
 * facts that fit in three figures. `--chars` sizes the name to its longest
 * line, so any name fits. Beside the surname the whole run of plates lies
 * dealt open, the cover's object (from md up).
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
    <section aria-labelledby="name" className="relative pt-6 lg:pt-10">
      {/* The run in hand: every plate, squared up beside the surname and dealt open on arrival. Drawn, no script. */}
      <div
        aria-hidden
        data-print="hide"
        className="hero-stack pointer-events-none absolute top-[min(14vw,15rem)] right-0 hidden h-[min(15vw,16rem)] w-[33%] md:block"
      >
        <StackPoster plates={plates} />
      </div>
      <p className="flex flex-wrap items-center gap-x-5 gap-y-1 meta">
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
        className="scroll-narrow relative z-20 mt-6 text-[length:min(var(--text-name),calc(var(--span)/(var(--chars)*0.64)))] leading-[0.84] [--span:92vw] lg:mt-9"
      />
      <div className="mt-10 grid gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:mt-14">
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
      <dl className="mt-12 grid grid-cols-3 gap-x-4 border-t-2 border-ink pt-4 lg:mt-16">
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
