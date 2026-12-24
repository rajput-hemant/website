"use client";

import * as React from "react";
import { Button } from "@/flavors/device/components/ui/button";
import { useUnit } from "@/flavors/device/components/unit/unit-provider";
import { levelsFor, programLabel } from "@/flavors/device/lib/product";
import type { ControlId } from "@/flavors/device/lib/scene/model";
import type { ViewId } from "@/flavors/device/lib/scene/poses";
import { unitSound } from "@/flavors/device/lib/sound/voices";
import {
  setExplode,
  stageStore,
  sweepFaders,
} from "@/flavors/device/lib/stage-store";
import {
  presets,
  press,
  release,
  select,
  showName,
  step,
} from "@/flavors/device/lib/unit-store";

import { sweepDrawnFaders } from "./drawn-sweep";

/** As the scene clock reads it, without pulling the clock into the page. */
const motionOn = () => document.documentElement.dataset.motion === "on";

const PRESET_KEYS: readonly ControlId[] = ["p1", "p2", "p3", "p4"];

const subscribeStage = (listener: () => void) => stageStore.subscribe(listener);
const closedNow = () => stageStore.getState().explode === 0;
const closedFirst = () => false;

/**
 * The part a feature describes, worked from its text: the display runs the
 * program's name again, the dial turns, the keys press, the faders run
 * their motors and the case opens and closes. Each goes through the same
 * stores as the unit itself, so the 3D unit (or the drawn one) does it in
 * view beside the text. A turn or a preset away from this page's program
 * comes back to it when the reader moves on (`ProductLeader`), and says so.
 */
export function PartAction({
  view,
  home,
}: {
  view: ViewId;
  /** The program this page is about. */
  home: number;
}) {
  const selected = useUnit((s) => s.selected);
  const programs = useUnit((s) => s.programs);
  const closed = React.useSyncExternalStore(
    subscribeStage,
    closedNow,
    closedFirst
  );
  const program = programs[selected];
  const away = selected !== home && program;
  const tap = (control: ControlId) => {
    unitSound("key");
    press(control);
    setTimeout(release, 140);
  };

  const status = away ? (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-soft">
      <span>
        Showing{" "}
        <span className="figure text-ink">
          {programLabel(selected + 1)}, {program.name}
        </span>
      </span>
      <button
        type="button"
        onClick={() => select(home)}
        className="min-h-11 underline underline-offset-4 fine:hover:text-ink"
      >
        Back to {programLabel(home + 1)}
      </button>
    </p>
  ) : null;

  let controls: React.ReactNode = null;
  if (view === "front" || view === "display") {
    controls = (
      <Button variant="outline" size="sm" onClick={showName}>
        Run the name
      </Button>
    );
  } else if (view === "dial") {
    controls = (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            unitSound("detent");
            step(-1);
          }}
        >
          <span aria-hidden>↺</span> Turn back
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            unitSound("detent");
            step(1);
          }}
        >
          Turn on <span aria-hidden>↻</span>
        </Button>
      </>
    );
  } else if (view === "keys") {
    const keys = presets(programs);
    controls =
      keys.length > 0
        ? keys.map((index, i) => {
            const control = PRESET_KEYS[i];
            const target = programs[index];
            if (!control || !target) return null;
            return (
              <Button
                key={control}
                variant="outline"
                size="sm"
                aria-label={`Preset ${i + 1}, ${target.name}`}
                title={target.name}
                aria-pressed={selected === index}
                onClick={() => tap(control)}
              >
                {i + 1}
              </Button>
            );
          })
        : null;
  } else if (view === "faders") {
    controls = (
      <Button
        variant="outline"
        size="sm"
        onClick={(e) => {
          // The live scene runs (and sounds) its own test; the drawn unit's
          // is run here, so the drawing answers the button too.
          const stage = e.currentTarget
            .closest(".product")
            ?.querySelector(".product-stage");
          const smooth = motionOn();
          if (
            stage &&
            sweepDrawnFaders(stage, levelsFor(program, programs), smooth) &&
            smooth
          ) {
            unitSound("motor");
          }
          sweepFaders();
        }}
      >
        Run the motors
      </Button>
    );
  } else if (view === "board") {
    controls = (
      <Button
        variant="outline"
        size="sm"
        aria-pressed={closed}
        onClick={() => setExplode(closed ? null : 0)}
      >
        {closed ? "Open the case" : "Close the case"}
      </Button>
    );
  }
  if (!controls) return null;
  return (
    <div className="part-action mt-6 grid gap-2 print:hidden">
      <p className="label text-faint">
        {view === "keys" ? "Presets on the unit" : "On the unit"}
      </p>
      <div className="flex flex-wrap gap-2">{controls}</div>
      {view === "dial" || view === "keys" ? (
        <div aria-live="polite">{status}</div>
      ) : null}
    </div>
  );
}
