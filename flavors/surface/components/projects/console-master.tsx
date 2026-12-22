"use client";

import * as React from "react";
import { Fader } from "@/flavors/surface/components/instruments/fader";
import { pad2, Seg } from "@/flavors/surface/components/ui/seg";
import { shownIndex, useKnob } from "@/flavors/surface/lib/knob/store";
import { soundsIfReady } from "@/flavors/surface/lib/sound/on-demand";
import { cn } from "@/flavors/surface/lib/utils";

import type { ProjectStatus } from "@/lib/data/types";

export type Preset = {
  slug: string;
  name: string;
  tagline: string;
  year: number | null;
  status: ProjectStatus;
  statusLabel: string;
  stack: readonly string[];
};

/** The mute groups: the lamp key's three states. */
const GROUPS: readonly {
  id: string;
  label: string;
  statuses: readonly ProjectStatus[];
}[] = [
  { id: "live", label: "Live", statuses: ["active", "maintained"] },
  { id: "wip", label: "In progress", statuses: ["wip"] },
  { id: "archived", label: "Archived", statuses: ["archived"] },
];

/**
 * The console's master section: the display that shows the preset under
 * the knob (or the strip under the pointer), the group mutes and the Since
 * fader. Muting a group, or pulling Since up past a strip's year, mutes
 * those strips (`data-muted` on the list item): they drop their fader and
 * dim, and a polite status line says how many stay live. Nothing is removed,
 * so every project stays one Tab and one Enter away.
 */
export function ConsoleMaster({
  presets,
  from,
  to,
  knob,
  children,
}: {
  presets: readonly Preset[];
  from: number;
  to: number;
  /** The knob module, rendered by the server page. */
  knob: React.ReactNode;
  /** The channel strips, rendered by the server page. */
  children: React.ReactNode;
}) {
  const shown = useKnob((s) =>
    s.count === presets.length ? shownIndex(s) : 0
  );
  const [muted, setMuted] = React.useState<ReadonlySet<string>>(new Set());
  const [since, setSince] = React.useState(from);

  const isMuted = React.useCallback(
    (preset: Preset) =>
      GROUPS.some(
        (group) => muted.has(group.id) && group.statuses.includes(preset.status)
      ) || (preset.year ?? to) < since,
    [muted, since, to]
  );
  const live = presets.filter((preset) => !isMuted(preset)).length;

  React.useEffect(() => {
    for (const preset of presets) {
      document
        .getElementById(`project-${preset.slug}`)
        ?.toggleAttribute("data-muted", isMuted(preset));
    }
  }, [presets, isMuted]);

  const preset = presets[shown];
  const toggle = (id: string) => {
    soundsIfReady((sounds) => sounds.playVoice(sounds.VOICES.latch));
    setMuted((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
      <div className="grid min-w-0 gap-3">
        {children}

        <section
          aria-labelledby="mutes"
          className="mod grid items-center gap-x-6 gap-y-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto]"
        >
          <div className="grid gap-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="mutes" className="legend">
                Mute groups
              </h2>
              <p role="status" className="legend text-ink">
                {live} of {presets.length} live
              </p>
            </div>
            <ul className="flex flex-wrap gap-2">
              {GROUPS.map((group) => {
                const on = muted.has(group.id);
                return (
                  <li key={group.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      data-voice="none"
                      onClick={() => toggle(group.id)}
                      className="key key-sm justify-start"
                    >
                      <span
                        aria-hidden
                        className={cn("led", on && "led-mute")}
                        data-on={on ? "" : undefined}
                      />
                      Mute {group.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="legend text-ink-2">
              <span className="hidden fine:inline">
                Hover or turn the knob to audition a strip. Click it to solo.
              </span>
              <span className="fine:hidden">
                Swipe the strips or turn the knob to audition one. Tap it to
                solo.
              </span>
            </p>
          </div>
          <div className="grid grid-cols-[auto_auto] items-center gap-x-3 justify-self-start sm:justify-self-end">
            <Fader
              name="console-since"
              label="Show presets from year"
              min={from}
              max={to}
              value={since}
              valueText={`From ${since}`}
              onChange={setSince}
              className="row-span-2 h-[5.5rem]"
            />
            <span aria-hidden className="legend self-end text-[0.6875rem]">
              Since
            </span>
            <span aria-hidden className="matrix self-start text-[0.8125rem]">
              {since}
            </span>
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
        <div aria-hidden className="mod p-2.5">
          <div className="glass grid gap-3 px-4 pt-3 pb-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="legend mb-1.5 text-[0.6875rem]">Preset</p>
                <Seg value={pad2(shown + 1)} className="h-11" />
              </div>
              <div className="text-right">
                <p className="legend mb-1.5 text-[0.6875rem]">Year</p>
                <Seg
                  value={preset?.year != null ? String(preset.year) : "----"}
                  className="h-7"
                />
              </div>
            </div>
            <p className="matrix border-t border-lcd-ink-2/35 pt-2.5 text-[1.375rem] leading-[1.05]">
              {preset?.name}
            </p>
            <p className="min-h-[2.6em] text-[0.875rem] leading-snug text-lcd-ink">
              {preset?.tagline}
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-lcd-ink-2/35 pt-2.5 text-[0.8125rem] leading-snug text-lcd-ink">
              <dt className="legend text-[0.6875rem]">Status</dt>
              <dd>{preset?.statusLabel}</dd>
              <dt className="legend text-[0.6875rem]">Stack</dt>
              <dd>{preset?.stack.join(", ") || "-"}</dd>
            </dl>
          </div>
        </div>

        {knob}
      </div>
    </div>
  );
}
