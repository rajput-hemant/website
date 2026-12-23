"use client";

import * as React from "react";
import { setPlaying, setSide, useDeck } from "@/flavors/runout/lib/deck";
import { flip, sideName } from "@/flavors/runout/lib/release";
import { releaseKeyOf } from "@/flavors/runout/lib/stage";

import { useSceneStore } from "@/lib/scene/store";

export type CaptionRelease = {
  key: string;
  catalogue: string;
  title: string;
};

const buttonClass =
  "press group invisible inline-flex min-h-11 items-center gap-2 px-1 font-mono text-micro tracking-[0.02em] text-soft transition-colors duration-(--duration-ui) live:visible fine:hover:text-ink aria-pressed:text-accent";

/**
 * What is on the turntable: catalogue number, title and side, in mono under
 * the stage. Hovering a row in the catalogue changes the record, and the
 * caption follows it. Live, two quiet controls: Play, a toggle that turns
 * the record under the light (with sound, when sound is on), and Turn over.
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
  const shown =
    releases.find((r) => r.key === active) ?? releases[current] ?? releases[0];
  if (!shown) return null;

  return (
    <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-6 border-t border-line pt-1">
      <p className="flex min-w-0 items-baseline gap-x-3 mono">
        <span className="text-ink">{shown.catalogue}</span>
        <span className="truncate">{shown.title}</span>
        <span aria-hidden className="invisible live:visible">
          {sideName(side)}
        </span>
      </p>
      <div data-print="hide" className="flex items-center gap-4">
        <button
          type="button"
          aria-pressed={playing}
          className={buttonClass}
          onClick={() => {
            setPlaying(!playing);
            setStatus(playing ? "Stopped" : "Playing");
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
