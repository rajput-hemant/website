import Link from "next/link";
import { SceneSlot } from "@/flavors/darkroom/components/site/scene-slot";
import { StripHead } from "@/flavors/darkroom/components/site/strip-head";
import { Art } from "@/flavors/darkroom/components/ui/art";
import { Container } from "@/flavors/darkroom/components/ui/container";
import type { Frame, RollFrame } from "@/flavors/darkroom/lib/roll";
import { encodeBoard } from "@/flavors/darkroom/lib/scene/prints";
import { cssVars } from "@/flavors/darkroom/lib/utils";

import { formatMonthYear } from "@/lib/format";

/**
 * The sink: the three baths a print goes through, in order, and the way
 * into the work. The developer is the live tray with a contact print of the
 * whole roll in it; the stop bath holds the role on the roll now; the fixer
 * holds the selects. The two small baths are CSS trays (a tilted plane and
 * a print that lifts out on hover or focus), each one a link.
 */
export function Sink({
  frames,
  roles,
}: {
  frames: readonly Frame[];
  roles: readonly RollFrame[];
}) {
  const selects = frames.filter((frame) => frame.select);
  const now = roles.find((role) => role.current) ?? roles.at(-1);
  const first = roles[0];
  return (
    <Container
      as="section"
      id="sink"
      aria-labelledby="sink-heading"
      className="mt-[clamp(1.5rem,1rem+1.5vw,2.5rem)] scroll-mt-6"
    >
      <StripHead
        id="sink-heading"
        step="Three baths"
        title="The sink"
        note="Developer, stop, fixer: in that order"
      />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
        <div className="min-w-0">
          <p className="mb-2 flex items-baseline justify-between gap-4 edge">
            <span>Bath 1 / Developer</span>
            <Link
              href="/projects"
              className="inline-flex min-h-11 items-center font-sans text-sm font-semibold tracking-normal text-ink normal-case underline decoration-line-strong underline-offset-[0.3em] fine:hover:decoration-grease"
            >
              Every frame, on the light table
            </Link>
          </p>
          <SceneSlot
            route="home"
            board={encodeBoard(frames)}
            label={`Contact print, ${frames.length} frames, ${selects.length} marked`}
          />
        </div>

        <div className="grid content-start gap-6 sm:grid-cols-2 lg:grid-cols-1">
          <Link href="/work" className="bath group" aria-labelledby="bath-stop">
            <span className="edge">Bath 2 / Stop</span>
            <span aria-hidden className="bath-well">
              <span className="bath-liquid">
                <span className="bath-print bath-note">
                  <span className="edge text-[0.6875rem] text-inherit">
                    Frame {now ? String(now.n).padStart(2, "0") : "00"}
                  </span>
                  <span className="mt-auto text-[1.125rem] leading-tight font-semibold">
                    {now?.role.company}
                  </span>
                  <span className="text-[0.8125rem]">{now?.role.title}</span>
                </span>
              </span>
            </span>
            <span className="grid gap-1">
              <span id="bath-stop" className="text-h3">
                Experience
              </span>
              <span className="text-sm text-soft">
                {roles.length} roles
                {first
                  ? `, since ${formatMonthYear(first.role.startDate)}`
                  : ""}
                {now?.current
                  ? `; now ${now.role.title} at ${now.role.company}`
                  : ""}
              </span>
            </span>
          </Link>

          <a href="#sheet" className="bath group" aria-labelledby="bath-fix">
            <span className="edge">Bath 3 / Fixer</span>
            <span aria-hidden className="bath-well">
              <span className="bath-liquid">
                {selects.slice(0, 3).map((frame, i) => (
                  <span
                    key={frame.project.id}
                    className="bath-print bath-fan"
                    style={cssVars({ "--i": String(i) })}
                  >
                    <Art archetype={frame.archetype} seed={frame.seed} />
                  </span>
                ))}
              </span>
            </span>
            <span className="grid gap-1">
              <span id="bath-fix" className="text-h3">
                The selects
              </span>
              <span className="text-sm text-soft">
                {selects.length} of {frames.length} frames marked to keep
              </span>
            </span>
          </a>
        </div>
      </div>
    </Container>
  );
}
