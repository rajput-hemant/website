"use client";

import * as React from "react";
import Link from "next/link";
import type { PatchField } from "@/flavors/surface/components/scene/instruments/patchfield";
import { soundsIfReady } from "@/flavors/surface/lib/sound/on-demand";
import { cn } from "@/flavors/surface/lib/utils";

import { useInstrument } from "../instruments/use-instrument";
import type { PatchMap } from "./patch-map";

type Point = { x: number; y: number };
type Layout = { jacks: Point[]; bus: Point };

const EMPTY: Layout = { jacks: [], bus: { x: 0, y: 0 } };

/** Jack and Bus centres, in px from the overlay's top-left. */
function measure(overlay: HTMLElement, field: HTMLElement): Layout {
  const box = overlay.getBoundingClientRect();
  const centre = (el: Element): Point => {
    const r = el.getBoundingClientRect();
    return {
      x: r.left + r.width / 2 - box.left,
      y: r.top + r.height / 2 - box.top,
    };
  };
  const bus = field.querySelector("[data-bus]");
  return {
    jacks: Array.from(field.querySelectorAll("[data-jack-socket]"), centre),
    bus: bus ? centre(bus) : { x: 0, y: 0 },
  };
}

/** The printed cable: from the Bus, sagging, into the patched jack (or hanging). */
function cablePath(layout: Layout, patched: number | null) {
  const { bus } = layout;
  const to = patched === null ? null : layout.jacks[patched];
  if (!to) {
    return `M${bus.x} ${bus.y} C${bus.x} ${bus.y + 24}, ${bus.x + 18} ${bus.y + 30}, ${bus.x + 18} ${bus.y + 46}`;
  }
  const span = Math.hypot(to.x - bus.x, to.y - bus.y);
  const low = Math.max(bus.y, to.y) + 16 + span * 0.16;
  return `M${bus.x} ${bus.y} Q${(bus.x + to.x) / 2} ${low}, ${to.x} ${to.y}`;
}

/** Side by side from `xl`: only then do the outputs sit beside the jacks. */
const WIDE = "(min-width: 80rem)";

const f = (n: number) => n.toFixed(1);

/**
 * The output cables, from the patched jack to the lamp of every lit output,
 * in px from the bay's top-left. Side by side they cross straight over;
 * stacked, they drop off the jack into the bay's left gutter and run down it
 * as a loom, each leaving it at its own lamp, so the link is still drawn
 * when the outputs are a screen below.
 */
function outputWires(bay: HTMLElement, patched: number | null): string[] {
  if (patched === null) return [];
  const wide = window.matchMedia(WIDE).matches;
  const box = bay.getBoundingClientRect();
  const jack = bay.querySelectorAll("[data-jack-socket]")[patched];
  if (!jack) return [];
  const j = jack.getBoundingClientRect();
  const x1 = j.left + j.width / 2 - box.left;
  const y1 = j.top + j.height / 2 - box.top;
  return Array.from(
    bay.querySelectorAll("#patch-outputs [data-lit] .led"),
    (led, n) => {
      const r = led.getBoundingClientRect();
      const x2 = r.left + r.width / 2 - box.left;
      const y2 = r.top + r.height / 2 - box.top;
      if (wide) {
        const reach = Math.max(40, (x2 - x1) * 0.7);
        return `M${f(x1)} ${f(y1)} C${f(x1 + reach)} ${f(y1 + 10)}, ${f(x2 - reach * 0.5)} ${f(y2)}, ${f(x2)} ${f(y2)}`;
      }
      // The loom: a few px apart in the gutter, never past the lamp's column.
      const g = Math.min(6 + n * 2.5, x2 - 4);
      const turn = Math.min(28, Math.max(8, (y2 - y1) / 4));
      return `M${f(x1)} ${f(y1)} C${f(x1)} ${f(y1 + turn)}, ${f(g)} ${f(y1 + turn * 0.4)}, ${f(g)} ${f(y1 + turn * 1.4)} L${f(g)} ${f(y2 - 10)} Q${f(g)} ${f(y2)}, ${f(x2)} ${f(y2)}`;
    }
  );
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/**
 * The back panel's patch bay. Every skill is a jack, grouped by kind; plug
 * one (press it) and the cable runs from the Bus into it, and every project
 * that lists the skill in its stack and every role whose own words name it
 * lights on the output side. The jacks are toggle buttons and the outputs
 * real links; the 3D field (jacks, plug and a catenary cable) is their face.
 */
export function SkillPatch({
  map,
  className,
}: {
  map: PatchMap;
  className?: string;
}) {
  const [patched, setPatched] = React.useState<number | null>(null);
  const [layout, setLayout] = React.useState<Layout>(EMPTY);
  const fieldRef = React.useRef<HTMLDivElement>(null);
  const read = React.useEffectEvent((overlay: HTMLElement) => {
    const field = fieldRef.current;
    return field ? measure(overlay, field) : EMPTY;
  });
  const first = React.useEffectEvent(() => patched);
  const { rootRef, hostRef, handle } = useInstrument<PatchField>(
    (host, options) =>
      import("@/flavors/surface/components/scene/instruments/patchfield").then(
        (m) => {
          const part = m.attachPatchField(host, options);
          const at = read(host);
          part.place(at.jacks, at.bus);
          part.patch(first());
          return part;
        }
      )
  );

  // Measure the jacks now and whenever the bay reflows.
  React.useEffect(() => {
    const overlay = rootRef.current;
    const field = fieldRef.current;
    if (!overlay || !field) return;
    const update = () => {
      const next = measure(overlay, field);
      setLayout(next);
      handle.current?.place(next.jacks, next.bus);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(field);
    return () => observer.disconnect();
  }, [rootRef, handle]);

  React.useEffect(() => {
    handle.current?.patch(patched);
  }, [handle, patched]);

  // The output cables follow the patch, the bay's reflow, the sticky
  // outputs on scroll and the bay's breakpoint; nothing runs while nothing
  // is patched.
  const bayRef = React.useRef<HTMLDivElement>(null);
  const [wires, setWires] = React.useState<string[]>([]);
  React.useLayoutEffect(() => {
    const bay = bayRef.current;
    if (!bay) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      setWires(outputWires(bay, patched));
    };
    update();
    if (patched === null) return;
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(soon);
    observer.observe(bay);
    window.addEventListener("scroll", soon, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", soon);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [patched]);

  const lit = new Set(patched === null ? [] : (map.lights[patched] ?? []));
  const names = map.groups.flatMap((group) => group.jacks);
  const projects = map.outputs.filter((o) => o.kind === "project");
  const roles = map.outputs.filter((o) => o.kind === "role");
  const litProjects = projects.filter((o) => lit.has(map.outputs.indexOf(o)));
  const litRoles = roles.filter((o) => lit.has(map.outputs.indexOf(o)));
  const status =
    patched === null
      ? "Nothing patched. Plug in a skill to light the work that used it."
      : `${names[patched] ?? ""} patched: ${plural(litProjects.length, "project")} and ${plural(litRoles.length, "role")} lit.`;

  const toggle = (n: number) => {
    setPatched((on) => (on === n ? null : n));
    soundsIfReady((sounds) => sounds.playVoice(sounds.VOICES.latch));
  };

  const starts = map.groups.map((_, g) =>
    map.groups.slice(0, g).reduce((sum, group) => sum + group.jacks.length, 0)
  );

  return (
    <div
      ref={bayRef}
      data-patch={patched === null ? undefined : "on"}
      className={cn(
        "relative grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] xl:items-start",
        className
      )}
    >
      {wires.length > 0 ? (
        <svg
          aria-hidden
          data-print="hide"
          data-output-wires={wires.length}
          className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible"
        >
          {wires.map((d, n) => (
            <path
              key={n}
              d={d}
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              className="patch-wire"
            />
          ))}
        </svg>
      ) : null}
      <div ref={fieldRef} className="patch-field mod relative p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="legend text-[0.6875rem]">Inputs</p>
          <span className="flex items-center gap-2">
            <span className="legend text-[0.6875rem]">Bus</span>
            <span data-bus className="jack-socket" />
          </span>
        </div>
        <div className="grid">
          {map.groups.map((group, g) => (
            <div
              key={group.id}
              role="group"
              aria-labelledby={`jacks-${group.id}`}
              className="patch-row"
            >
              <h3
                id={`jacks-${group.id}`}
                className="legend pt-2.5 text-[0.6875rem]"
              >
                {group.title}
              </h3>
              <ul className="flex flex-wrap gap-x-1.5 gap-y-2">
                {group.jacks.map((skill, k) => {
                  const i = (starts[g] ?? 0) + k;
                  return (
                    <li key={skill}>
                      <button
                        type="button"
                        aria-pressed={patched === i}
                        onClick={() => toggle(i)}
                        className="jack"
                      >
                        <span data-jack-socket className="jack-socket" />
                        <span className="jack-label">{skill}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <span
          ref={rootRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 block"
        >
          <svg
            data-bench-poster
            className="absolute inset-0 size-full overflow-visible"
          >
            {layout.jacks.length > 0 && (
              <path
                d={cablePath(layout, patched)}
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                className="patch-cable"
              />
            )}
          </svg>
          <span
            ref={hostRef}
            data-bench-host
            className="absolute inset-0 block"
          />
        </span>
      </div>

      <div
        id="patch-outputs"
        className="patch-outputs mod grid scroll-mt-28 content-start gap-4 p-4 sm:p-5 xl:sticky xl:top-[calc(var(--header-height)+1rem)]"
      >
        <p className="legend text-[0.6875rem]">Outputs</p>
        <p role="status" className="text-sm text-ink-2">
          {status}
        </p>
        {[
          { title: "Projects", items: projects },
          { title: "Roles", items: roles },
        ].map(
          (column) =>
            column.items.length > 0 && (
              <div key={column.title}>
                <h3 className="legend mb-2 border-b border-seam pb-1.5 text-[0.6875rem]">
                  {column.title}
                </h3>
                <ul className="grid gap-1.5">
                  {column.items.map((output) => {
                    const on = lit.has(map.outputs.indexOf(output));
                    return (
                      <li
                        key={output.id}
                        data-lit={on ? "" : undefined}
                        className="patch-output"
                      >
                        <span
                          aria-hidden
                          className="led"
                          data-on={on ? "" : undefined}
                        />
                        <Link href={output.href} className="min-w-0">
                          <span className="block truncate font-medium">
                            {output.label}
                          </span>
                          <span className="block truncate text-[0.8125rem] text-ink-2 xl:hidden">
                            {output.detail}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )
        )}
      </div>
    </div>
  );
}
