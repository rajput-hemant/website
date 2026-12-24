"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  levelsFor,
  pad2,
  productionStates,
  programLabel,
} from "@/flavors/device/lib/product";
import { dialAngle } from "@/flavors/device/lib/scene/drawing";
import type { ControlId } from "@/flavors/device/lib/scene/model";
import { unitSound } from "@/flavors/device/lib/sound/voices";
import {
  DETENT_PX,
  hold,
  presetIndex,
  press,
  release,
  select,
  selectedHref,
  step,
  unitStore,
} from "@/flavors/device/lib/unit-store";
import { cn } from "@/flavors/device/lib/utils";

import { useUnit } from "./unit-provider";

const PRESETS = ["p1", "p2", "p3", "p4"] satisfies ControlId[];

/** A key on the panel: held while pressed, acting on click like the unit's. */
function PanelKey({
  control,
  label,
  pressed,
  className,
  children,
}: {
  control: ControlId;
  label: string;
  pressed?: boolean | undefined;
  className?: string;
  children: React.ReactNode;
}) {
  const held = useUnit((s) => s.pressed === control);
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      data-pressed={held ? "" : undefined}
      onPointerDown={(event) => {
        if (event.button === 0) hold(control);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onBlur={release}
      onClick={(event) => {
        press(control);
        // From the keyboard there is no pointer up: let the key spring back.
        if (event.detail === 0) window.setTimeout(release, 140);
      }}
      className={cn(
        "hw-key grid h-12 min-w-12 place-items-center px-3 font-mono text-label-lg text-ink",
        className
      )}
    >
      {children}
    </button>
  );
}

/**
 * The program dial's twin: a slider. Arrows step, Home and End jump to the
 * ends, Enter opens the program; a pointer drags it round one detent at a
 * time, as on the unit.
 */
function ProgramDial() {
  const router = useRouter();
  const selected = useUnit((s) => s.selected);
  const programs = useUnit((s) => s.programs);
  const count = programs.length;
  const program = programs[selected];
  const drag = React.useRef<{ id: number; x: number; turned: number } | null>(
    null
  );
  const angle = (dialAngle(selected, count) * 180) / Math.PI;

  const onKeyDown = (event: React.KeyboardEvent) => {
    const keys: Record<string, () => void> = {
      ArrowRight: () => step(1),
      ArrowUp: () => step(1),
      ArrowLeft: () => step(-1),
      ArrowDown: () => step(-1),
      // The big steps stop at the ends; the arrows go round, as the dial does.
      PageUp: () => select(Math.min(count - 1, selected + 3)),
      PageDown: () => select(Math.max(0, selected - 3)),
      Home: () => select(0),
      End: () => select(count - 1),
      Enter: () => router.push(selectedHref()),
    };
    const run = keys[event.key];
    if (!run) return;
    event.preventDefault();
    const before = unitStore.getState().selected;
    run();
    if (unitStore.getState().selected !== before) unitSound("detent");
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Program dial"
      aria-valuemin={1}
      aria-valuemax={Math.max(1, count)}
      aria-valuenow={selected + 1}
      aria-valuetext={
        program
          ? `${programLabel(selected + 1)}, ${program.name}`
          : "No program"
      }
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        drag.current = { id: event.pointerId, x: event.clientX, turned: 0 };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const d = drag.current;
        if (!d || d.id !== event.pointerId) return;
        // Nothing held: the release was lost, so the drag is over.
        if (event.buttons === 0) {
          drag.current = null;
          return;
        }
        const detents = Math.trunc((event.clientX - d.x) / DETENT_PX);
        while (d.turned !== detents) {
          const dir = detents > d.turned ? 1 : -1;
          d.turned += dir;
          step(dir);
          unitSound("detent");
        }
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onDragStart={(event) => event.preventDefault()}
      className="group/dial relative grid size-[4.5rem] shrink-0 cursor-grab touch-none place-items-center rounded-full select-none active:cursor-grabbing"
    >
      <svg aria-hidden viewBox="-36 -36 72 72" className="absolute inset-0">
        {programs.map((entry, i) => {
          const a = dialAngle(i, count);
          const lit = i === selected;
          return (
            <line
              key={entry.slug}
              x1={Math.sin(a) * 31}
              y1={-Math.cos(a) * 31}
              x2={Math.sin(a) * (lit ? 35 : 34)}
              y2={-Math.cos(a) * (lit ? 35 : 34)}
              strokeWidth={lit ? 2 : 1}
              className={lit ? "stroke-signal" : "stroke-line-strong"}
            />
          );
        })}
      </svg>
      <span
        aria-hidden
        style={{ rotate: `${angle}deg` }}
        className="relative block size-[3.25rem] rounded-full bg-raise shadow-key transition-[rotate] duration-200 ease-out"
      >
        <span className="absolute top-1.5 left-1/2 h-3 w-0.5 -translate-x-1/2 rounded-full bg-signal" />
      </span>
    </div>
  );
}

/**
 * Says the new program, briefly, when a key or the unit changes it. The
 * dial announces its own value as it turns, so a change made from the
 * focused dial stays quiet here rather than being read twice. Written to
 * the node directly: a polite region that re-rendered the whole display
 * read the tagline and the state on every detent.
 */
function Announcer() {
  const ref = React.useRef<HTMLParagraphElement>(null);
  React.useEffect(
    () =>
      unitStore.subscribe((state, prev) => {
        const node = ref.current;
        if (!node) return;
        if (state.armed && !prev.armed) {
          const woken = state.programs[state.selected];
          node.textContent = woken
            ? `${programLabel(state.selected + 1)}, ${woken.name}: tap the display again to open it`
            : "";
          return;
        }
        if (state.steps === prev.steps) return;
        const focused = document.activeElement;
        if (focused?.getAttribute("role") === "slider") {
          return;
        }
        const program = state.programs[state.selected];
        node.textContent = program
          ? `${programLabel(state.selected + 1)}, ${program.name}`
          : "";
      }),
    []
  );
  return <p ref={ref} aria-live="polite" className="sr-only" />;
}

/** One fader's reading as a bar, with its value in figures. */
function Level({
  name,
  level,
  value,
}: {
  name: string;
  level: number;
  value: string;
}) {
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3">
      <dt className="label">{name}</dt>
      <dd className="contents">
        <span aria-hidden className="relative h-1.5 rounded-full bg-sunk">
          <span
            style={{ width: `${Math.round(level * 100)}%` }}
            className="absolute inset-y-0 left-0 rounded-full bg-ink transition-[width] duration-500 ease-out"
          />
        </span>
        <span className="min-w-[13ch] text-right figure text-label-lg">
          {value}
        </span>
      </dd>
    </div>
  );
}

/**
 * The unit's front panel in HTML: the display as a live readout, the dial,
 * back and forward, the four presets and the open key. It drives the same
 * store as the 3D unit, so it works with the scene off, and it is how a
 * keyboard or a screen reader plays the unit.
 */
export function ControlPanel({
  variant = "panel",
  className,
}: {
  /**
   * `panel`: the display, the controls and the levels in one module.
   * `strip`: the controls alone, for a page whose readout sits elsewhere.
   */
  variant?: "panel" | "strip";
  className?: string;
}) {
  const strip = variant === "strip";
  const selected = useUnit((s) => s.selected);
  const programs = useUnit((s) => s.programs);
  const program = programs[selected];
  const count = programs.length;
  const [year, stack, state] = levelsFor(program, programs);
  const href = selectedHref({
    programs,
    selected,
    pressed: null,
    hovered: null,
    armed: false,
    steps: 0,
    shows: 0,
  });
  const presetName = (control: ControlId) => {
    const index = presetIndex(programs, control);
    return index === null ? undefined : programs[index]?.name;
  };

  return (
    <section
      aria-label="Unit controls"
      className={cn(
        strip
          ? "flex flex-wrap items-center justify-center gap-x-5 gap-y-4"
          : "module grid gap-5 rounded-[14px] p-4 sm:p-5",
        className
      )}
    >
      <Announcer />
      {strip ? null : (
        <div className="glass grid min-h-[7.5rem] grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1 rounded-[8px] px-4 py-3.5">
          <p className="row-span-2 self-start figure text-[2.75rem] leading-none tracking-[-0.04em] text-dot">
            {pad2(selected + 1)}
            <span className="sr-only"> of {count}:</span>
          </p>
          <p className="flex items-center justify-between gap-3 font-mono text-label tracking-[0.06em] text-dot/60 uppercase">
            <span>
              {programLabel(selected + 1)} / {pad2(count)}
            </span>
            {program ? (
              <span className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="led"
                  data-on={program.status === "active" ? "" : undefined}
                />
                {productionStates[program.status].word}
              </span>
            ) : null}
          </p>
          <div className="min-w-0">
            <p className="truncate text-h3 leading-tight text-dot">
              {program?.name ?? "No programs"}
            </p>
            <p className="mt-1 line-clamp-2 text-sm text-dot/70">
              {program?.tagline}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-4 max-sm:justify-center">
        <ProgramDial />
        <div className="flex gap-2">
          <PanelKey control="prev" label="Previous program">
            <svg
              aria-hidden
              viewBox="0 0 12 12"
              className="size-3 fill-current"
            >
              <path d="M8.5 1.5v9L2 6z" />
            </svg>
          </PanelKey>
          <PanelKey control="next" label="Next program">
            <svg
              aria-hidden
              viewBox="0 0 12 12"
              className="size-3 fill-current"
            >
              <path d="M3.5 1.5v9L10 6z" />
            </svg>
          </PanelKey>
        </div>
        <div className="flex gap-2" role="group" aria-label="Presets">
          {PRESETS.map((control, i) => {
            const name = presetName(control);
            const index = presetIndex(programs, control);
            return (
              <PanelKey
                key={control}
                control={control}
                label={
                  name ? `Preset ${i + 1}: ${name}` : `Preset ${i + 1}, empty`
                }
                pressed={index !== null && index === selected}
                className="relative min-w-11 aria-pressed:text-signal-ink"
              >
                {i + 1}
              </PanelKey>
            );
          })}
        </div>
        {strip ? null : (
          <Link
            href={href}
            data-voice="beep"
            className="ml-auto inline-flex h-12 items-center gap-2.5 rounded-full bg-signal pr-5 pl-4 font-mono text-label-lg tracking-[0.06em] text-on-signal uppercase shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)] transition-[filter] duration-(--duration-ui) fine:hover:brightness-105"
          >
            <svg
              aria-hidden
              viewBox="0 0 12 12"
              className="size-3 fill-none stroke-current stroke-[1.6]"
            >
              <path d="M10 2v4.5H2.5M5 4 2.5 6.5 5 9" />
            </svg>
            Open {programLabel(selected + 1)}
            <span className="sr-only">: {program?.name}</span>
          </Link>
        )}
      </div>

      {strip ? null : (
        <dl className="grid gap-2.5 border-t border-line pt-4">
          <Level
            name="Year"
            level={year}
            value={String(program?.year ?? "n/a")}
          />
          <Level
            name="Stack"
            level={stack}
            value={`${program?.stack ?? 0} parts`}
          />
          <Level
            name="State"
            level={state}
            value={program ? productionStates[program.status].word : "n/a"}
          />
        </dl>
      )}
    </section>
  );
}
