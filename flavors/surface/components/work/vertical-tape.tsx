import { layTape } from "@/flavors/surface/lib/tape";
import { cn } from "@/flavors/surface/lib/utils";

import type { Experience } from "@/lib/data/types";

import { Playhead } from "./playhead";

/**
 * The multitrack stood on end for the /work rail: today at the top, one
 * lane per role, each clip as tall as the role was long. A clip lights when
 * the knob (or the page's scroll) reaches its track, so the rail always
 * shows where the strip in view sits on the tape. Decorative: the role
 * strips beside it carry the dates in text.
 */
export function VerticalTape({
  roles,
  today,
  className,
}: {
  roles: readonly Experience[];
  today: Date;
  className?: string;
}) {
  const tape = layTape(roles, today);
  return (
    <div
      aria-hidden
      className={cn("mod flex min-h-[16rem] flex-col p-2.5", className)}
    >
      <div className="flex items-baseline justify-between px-1.5 pb-2">
        <span className="legend text-[0.6875rem]">Tape</span>
        <span className="legend flex items-center gap-1.5 text-[0.6875rem]">
          <span className="inline-block h-px w-3 bg-signal" /> Today
        </span>
      </div>
      <div className="glass flex min-h-0 flex-1 flex-col py-3 pr-2 pl-11">
        <div className="relative min-h-0 flex-1">
          {tape.years.map(({ year, left }) => (
            <span
              key={year}
              className="absolute inset-x-0 border-t border-lcd-ink-2/30"
              style={{ top: `${(1 - left) * 100}%` }}
            >
              <span className="legend absolute -top-2 -left-10 text-[0.6875rem]">
                {year}
              </span>
            </span>
          ))}
          <ol
            className="absolute inset-0 grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${roles.length}, minmax(0, 1fr))`,
            }}
          >
            {roles.map((role, i) => {
              const clip = tape.clips[i];
              if (!clip) return null;
              return (
                <li key={role.id} className="relative">
                  <span
                    data-knob-mirror={i}
                    className="vtape-clip"
                    style={{
                      top: `${(1 - clip.left - clip.width) * 100}%`,
                      height: `${clip.width * 100}%`,
                    }}
                  >
                    {clip.ongoing && <span data-on className="led" />}
                  </span>
                </li>
              );
            })}
          </ol>
          <Playhead
            vertical
            roles={roles.map(({ id, startDate, endDate }) => ({
              id,
              startDate,
              endDate,
            }))}
            built={tape.now}
          />
        </div>
      </div>
      <ol
        className="grid gap-1.5 pt-1.5 pr-2 pl-11"
        style={{
          gridTemplateColumns: `repeat(${roles.length}, minmax(0, 1fr))`,
        }}
      >
        {roles.map((role, i) => (
          <li key={role.id} className="legend text-center text-[0.6875rem]">
            T{i + 1}
          </li>
        ))}
      </ol>
    </div>
  );
}
