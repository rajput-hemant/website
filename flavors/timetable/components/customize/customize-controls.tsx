"use client";

import * as React from "react";
import { SegmentedControl } from "@/flavors/timetable/components/ui/segmented-control";
import { Switch } from "@/flavors/timetable/components/ui/switch";
import type { Prefs, SceneLevel, Theme } from "@/flavors/timetable/lib/prefs";
import { isSceneLevel, isTheme } from "@/flavors/timetable/lib/prefs";
import {
  resetPrefs,
  setPrefs,
  usePrefs,
} from "@/flavors/timetable/lib/prefs-store";
import { VOICES } from "@/flavors/timetable/lib/sound/voices";
import { Monitor, Moon, RotateCcw, Sun } from "lucide-react";

import { playVoice } from "@/lib/sound";
import { RefreshSiteButton } from "@/components/semantic/owner/refresh-site-button";
import {
  useCoarsePointer,
  useFinePointer,
  usePrefersReducedMotion,
} from "@/components/semantic/use-media-query";

import { ControlRow } from "./control-row";

const themeOptions: { value: Theme; label: React.ReactNode }[] = [
  {
    value: "system",
    label: (
      <>
        <Monitor aria-hidden className="size-3.5" />
        Auto
      </>
    ),
  },
  {
    value: "light",
    label: (
      <>
        <Sun aria-hidden className="size-3.5" />
        Day
      </>
    ),
  },
  {
    value: "dark",
    label: (
      <>
        <Moon aria-hidden className="size-3.5" />
        Night
      </>
    ),
  },
];

const sceneOptions: { value: SceneLevel; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "low", label: "Low" },
  { value: "off", label: "Off" },
];

type SwitchKey = "sound" | "haptics" | "linkPreviews";

const allSwitches: {
  key: SwitchKey;
  label: string;
  note: string;
  /** Shown only for a finger (haptics) or only for a mouse (previews). */
  pointer?: "coarse" | "fine";
}[] = [
  { key: "sound", label: "Sound", note: "Flaps, chimes and the validator" },
  {
    key: "haptics",
    label: "Haptics",
    note: "A tap under the finger",
    pointer: "coarse",
  },
  {
    key: "linkPreviews",
    label: "Previews",
    note: "Hover cards on links",
    pointer: "fine",
  },
];

/**
 * Every visitor preference: theme, motion, 3D scene quality, sound and
 * link previews, plus a reset. Corner radius and layout
 * come from the popover/dialog that hosts this.
 */
export function CustomizeControls({
  inSheet = false,
}: {
  /** In the phone sheet, whose own header carries the title and close. */
  inSheet?: boolean;
}) {
  const prefs = usePrefs();
  const reducedMotion = usePrefersReducedMotion();
  const coarse = useCoarsePointer();
  const fine = useFinePointer();
  const switches = allSwitches.filter(
    ({ pointer }) => !pointer || (pointer === "coarse" ? coarse : fine)
  );
  const id = React.useId();
  const labelId = (name: string) => `${id}-${name}`;
  const motionNoteId = labelId("motion-note");

  const setSwitch = (key: SwitchKey, checked: boolean) => {
    const patch: Partial<Prefs> = { [key]: checked };
    setPrefs(patch);
    // This click is the user gesture that unlocks WebAudio.
    if (key === "sound" && checked) playVoice(VOICES.clunk);
  };

  return (
    <div className={inSheet ? "grid gap-4" : "grid gap-4 p-4"}>
      {inSheet ? null : (
        <p className="text-lead leading-none font-extrabold">Customize</p>
      )}

      <ControlRow label="Theme" labelId={labelId("theme")}>
        <SegmentedControl
          aria-labelledby={labelId("theme")}
          value={prefs.theme}
          onValueChange={(theme) => {
            if (isTheme(theme)) setPrefs({ theme });
          }}
          options={themeOptions}
          className="grid w-full grid-cols-3"
        />
      </ControlRow>

      <ControlRow label="Motion" labelId={labelId("motion")}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-ink-soft">
            {reducedMotion ? (
              <span id={motionNoteId} className="flex items-center gap-2">
                <span aria-hidden className="size-1.5 rounded-full bg-signal" />
                Reduced motion is on in your system
              </span>
            ) : (
              "Flaps, line drawing and the swinging sign"
            )}
          </span>
          <Switch
            aria-labelledby={labelId("motion")}
            aria-describedby={reducedMotion ? motionNoteId : undefined}
            checked={prefs.motion}
            onCheckedChange={(motion: boolean) => setPrefs({ motion })}
          />
        </div>
      </ControlRow>

      <ControlRow label="3D sign" labelId={labelId("scene")}>
        <SegmentedControl
          aria-labelledby={labelId("scene")}
          value={prefs.scene}
          onValueChange={(scene) => {
            if (isSceneLevel(scene)) setPrefs({ scene });
          }}
          options={sceneOptions}
          className="grid w-full grid-cols-3"
        />
      </ControlRow>

      {switches.map(({ key, label, note }) => (
        <ControlRow key={key} label={label} labelId={labelId(key)}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-ink-soft">{note}</span>
            <Switch
              aria-labelledby={labelId(key)}
              checked={prefs[key]}
              onCheckedChange={(checked: boolean) => setSwitch(key, checked)}
            />
          </div>
        </ControlRow>
      ))}

      <RefreshSiteButton
        containerClassName="flex items-center justify-between gap-3 border-t border-rule pt-3"
        statusClassName="font-mono text-mono-xs tracking-[0.14em] text-ink-faint uppercase"
        className="flex items-center gap-1.5 rounded-sm font-mono text-mono-xs text-ink-soft transition-colors duration-(--duration-press) ease-enter hover:text-ink"
      />
      <div className="-mx-4 -mb-4 flex items-center justify-between border-t border-rule bg-surface px-4 py-2.5">
        <span className="font-mono text-mono-xs tracking-[0.14em] text-ink-faint uppercase">
          Saved in this browser
        </span>
        <button
          type="button"
          onClick={resetPrefs}
          className="flex items-center gap-1.5 rounded-sm font-mono text-mono-xs text-ink-soft transition-colors duration-(--duration-press) ease-enter hover:text-ink"
        >
          <RotateCcw aria-hidden strokeWidth={2} className="size-3" />
          Reset
        </button>
      </div>
    </div>
  );
}
