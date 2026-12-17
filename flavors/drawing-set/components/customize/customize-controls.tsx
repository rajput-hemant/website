"use client";

import * as React from "react";
import { SegmentedControl } from "@/flavors/drawing-set/components/ui/segmented-control";
import { Switch } from "@/flavors/drawing-set/components/ui/switch";
import { revealTheme } from "@/flavors/drawing-set/lib/interaction/theme-reveal";
import {
  isSceneLevel,
  isTheme,
  type Prefs,
  type SceneLevel,
  type Theme,
} from "@/flavors/drawing-set/lib/prefs";
import {
  resetPrefs,
  setPrefs,
  usePrefs,
} from "@/flavors/drawing-set/lib/prefs-store";
import { VOICES } from "@/flavors/drawing-set/lib/sound/voices";
import { Monitor, Moon, RotateCcw, Sun } from "lucide-react";

import { playVoice } from "@/lib/sound";
import { RefreshSiteButton } from "@/components/semantic/owner/refresh-site-button";
import {
  useCoarsePointer,
  useFinePointer,
  usePrefersReducedMotion,
} from "@/components/semantic/use-media-query";

import { AccentPicker } from "./accent-picker";
import { ControlRow } from "./control-row";

const themeOptions: { value: Theme; label: React.ReactNode }[] = [
  {
    value: "system",
    label: (
      <span className="inline-flex items-center gap-1.5">
        <Monitor aria-hidden className="size-3.5" />
        Auto
      </span>
    ),
  },
  {
    value: "light",
    label: (
      <span className="inline-flex items-center gap-1.5">
        <Sun aria-hidden className="size-3.5" />
        Light
      </span>
    ),
  },
  {
    value: "dark",
    label: (
      <span className="inline-flex items-center gap-1.5">
        <Moon aria-hidden className="size-3.5" />
        Dark
      </span>
    ),
  },
];

const sceneOptions: { value: SceneLevel; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "low", label: "Low" },
  { value: "off", label: "Off" },
];

type SwitchKey = "cursor" | "sound" | "haptics" | "linkPreviews";

const switches: {
  key: SwitchKey;
  label: string;
  fineOnly?: boolean;
  coarseOnly?: boolean;
}[] = [
  { key: "cursor", label: "Cursor", fineOnly: true },
  { key: "sound", label: "Sound" },
  { key: "haptics", label: "Haptics", coarseOnly: true },
  { key: "linkPreviews", label: "Link previews" },
];

/**
 * Every visitor preference: theme, accent, motion, 3D scene quality, cursor
 * follower, sound, haptics (touch only) and link previews, plus a reset. Corner radius and layout
 * come from the popover/dialog that hosts this.
 */
export function CustomizeControls() {
  const prefs = usePrefs();
  const reducedMotion = usePrefersReducedMotion();
  const fine = useFinePointer();
  const coarse = useCoarsePointer();
  const id = React.useId();
  const labelId = (name: string) => `${id}-${name}`;
  const motionNoteId = labelId("motion-note");
  const headingRef = React.useRef<HTMLParagraphElement>(null);
  // The desktop popover's dialog has no name of its own (the shared Popover
  // takes no label), so it borrows this heading's.
  React.useEffect(() => {
    const heading = headingRef.current;
    const dialog = heading?.closest('[role="dialog"]');
    if (
      heading &&
      dialog &&
      !dialog.hasAttribute("aria-label") &&
      !dialog.hasAttribute("aria-labelledby")
    )
      dialog.setAttribute("aria-labelledby", heading.id);
  }, []);

  const setSwitch = (key: SwitchKey, checked: boolean) => {
    const patch: Partial<Prefs> = { [key]: checked };
    setPrefs(patch);
    // This click is the user gesture that unlocks WebAudio.
    if (key === "sound" && checked) playVoice(VOICES.clutch);
  };

  return (
    <div className="grid gap-4 p-4">
      <p
        ref={headingRef}
        id={labelId("title")}
        className="font-mono text-mono-xs tracking-[0.14em] text-ink uppercase"
      >
        Customize
      </p>

      <ControlRow label="Theme" labelId={labelId("theme")}>
        <SegmentedControl
          aria-labelledby={labelId("theme")}
          value={prefs.theme}
          onValueChange={(theme) => {
            if (isTheme(theme)) revealTheme(theme);
          }}
          options={themeOptions}
        />
      </ControlRow>

      <ControlRow label="Accent" labelId={labelId("accent")}>
        <AccentPicker
          labelId={labelId("accent")}
          hue={prefs.accentHue}
          onHueChange={(accentHue) => setPrefs({ accentHue })}
        />
      </ControlRow>

      <ControlRow label="Motion" labelId={labelId("motion")}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-ink-soft">
            {reducedMotion ? (
              <span id={motionNoteId} className="flex items-center gap-2">
                <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                Reduced motion is on in your system
              </span>
            ) : (
              "Reveals, transitions and camera moves"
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

      <ControlRow label="3D scene" labelId={labelId("scene")}>
        <SegmentedControl
          aria-labelledby={labelId("scene")}
          value={prefs.scene}
          onValueChange={(scene) => {
            if (isSceneLevel(scene)) setPrefs({ scene });
          }}
          options={sceneOptions}
        />
      </ControlRow>

      {switches
        .filter(
          ({ fineOnly, coarseOnly }) =>
            (!fineOnly || fine) && (!coarseOnly || coarse)
        )
        .map(({ key, label }) => (
          <ControlRow key={key} label={label} labelId={labelId(key)}>
            <div className="flex justify-end">
              <Switch
                aria-labelledby={labelId(key)}
                checked={prefs[key]}
                onCheckedChange={(checked: boolean) => setSwitch(key, checked)}
              />
            </div>
          </ControlRow>
        ))}

      <RefreshSiteButton
        containerClassName="flex items-center justify-between gap-3 border-t border-line pt-3"
        statusClassName="font-mono text-mono-xs tracking-[0.14em] text-ink-faint uppercase"
        className="flex items-center gap-1.5 font-mono text-mono-xs text-ink-soft transition-colors duration-(--duration-press) ease-enter hover:text-ink"
      />
      <div className="-mx-4 -mb-4 flex items-center justify-between border-t border-line bg-sheet-deep px-4 py-2.5">
        <span className="font-mono text-mono-xs tracking-[0.14em] text-ink-faint uppercase">
          Saved in this browser
        </span>
        <button
          type="button"
          onClick={resetPrefs}
          className="flex items-center gap-1.5 font-mono text-mono-xs text-ink-soft transition-colors duration-(--duration-press) ease-enter hover:text-ink"
        >
          <RotateCcw aria-hidden strokeWidth={2} className="size-3" />
          Reset
        </button>
      </div>
    </div>
  );
}
