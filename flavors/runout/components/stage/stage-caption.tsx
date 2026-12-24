"use client";

import * as React from "react";
import {
  PLAY_LIMIT,
  setPlaying,
  setSide,
  useDeck,
} from "@/flavors/runout/lib/deck";
import { flip, sideName } from "@/flavors/runout/lib/release";
import { releaseKeyOf } from "@/flavors/runout/lib/stage";

import { useSceneStore } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

export type CaptionRelease = {
  key: string;
  catalogue: string;
  title: string;
};

/** How long a play lasts, as a sleeve lists a side: "1:30". */
const playTime = `${Math.floor(PLAY_LIMIT / 60)}:${String(PLAY_LIMIT % 60).padStart(2, "0")}`;

const buttonClass =
  "press group inline-flex min-h-11 items-center gap-2 px-1 font-mono text-micro tracking-[0.02em] text-soft transition-colors duration-(--duration-ui) fine:hover:text-ink aria-pressed:text-accent";

/**
 * What is on the turntable: catalogue number, title and side, in mono under
 * the stage. Hovering a row in the catalogue changes the record, and the
 * caption follows it. Live, two quiet controls: Play, a toggle that turns
 * the record under the light (with sound, when sound is on), and Turn over.
 * With motion off nothing turns: Play sets the stylus down, the caption
 * says so in words, and the play ends after as long as a live one may
 * last, as a side does.
 */
export function StageCaption({
  releases,
  current,
}: {
  releases: readonly CaptionRelease[];
  current: number;
}) {
  const active = useSceneStore((s) => releaseKeyOf(s.active));
  const playing = useDeck((d) => d.playing);
  const side = useDeck((d) => d.side);
  const [status, setStatus] = React.useState("");
  const motionOn = useMotionOn();
  const still = playing && !motionOn;

  // A still play ends too: the live record and the CSS spin stop after
  // PLAY_LIMIT, and so does the stylus set down with motion off.
  React.useEffect(() => {
    if (!still) return;
    const timer = setTimeout(() => {
      setPlaying(false);
      setStatus("Stopped");
    }, PLAY_LIMIT * 1000);
    return () => clearTimeout(timer);
  }, [still]);
  const shown =
    releases.find((r) => r.key === active) ?? releases[current] ?? releases[0];
  if (!shown) return null;

  return (
    <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-6 border-t border-line pt-1">
      <p className="flex min-w-0 items-baseline gap-x-3 mono">
        <span className="text-ink">{shown.catalogue}</span>
        <span className="truncate">{shown.title}</span>
        <span aria-hidden>{sideName(side)}</span>
        {still ? (
          <span aria-hidden className="text-accent" data-still-play>
            Needle down, {playTime}
          </span>
        ) : null}
      </p>
      <div data-print="hide" className="flex items-center gap-4">
        <button
          type="button"
          aria-pressed={playing}
          className={buttonClass}
          onClick={() => {
            setPlaying(!playing);
            setStatus(
              playing
                ? "Stopped"
                : motionOn
                  ? "Playing"
                  : `Needle down for ${playTime}, motion off`
            );
          }}
        >
          <span
            aria-hidden
            className="inline-block size-2 rounded-full border border-current transition-colors duration-(--duration-ui) group-aria-pressed:bg-current"
          />
          {/* One name for a toggle: aria-pressed says whether it is on. */}
          Play
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            const next = flip(side);
            setSide(next);
            setStatus(`${sideName(next)} up`);
          }}
        >
          Turn over to {sideName(flip(side))}
        </button>
        <span role="status" className="sr-only">
          {status}
        </span>
      </div>
    </div>
  );
}
