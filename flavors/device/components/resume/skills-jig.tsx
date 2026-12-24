"use client";

import * as React from "react";
import Link from "next/link";
import { contactLine, type Jig, type Probe } from "@/flavors/device/lib/jig";
import { programLabel } from "@/flavors/device/lib/product";
import { unitSound } from "@/flavors/device/lib/sound/voices";

const PITCH = 44;
const PAD_Y = 112;
const PLATE_Y = 24;
const BUS_Y = 152;

function Fixture({
  probe,
  programs,
}: {
  probe: Probe;
  programs: Jig["programs"];
}) {
  const width = Math.max(programs.length * PITCH + 24, 240);
  const x0 = (width - (programs.length - 1) * PITCH) / 2;
  const touched = new Set(probe.contacts);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} 168`}
      className="block h-auto w-full"
    >
      {/* The board under test, with a trace from each pad to the edge connector. */}
      <rect
        x={6}
        y={92}
        width={width - 12}
        height={70}
        rx={6}
        className="fill-[var(--color-scene-board)]"
      />
      <rect
        x={x0 - 12}
        y={BUS_Y}
        width={(programs.length - 1) * PITCH + 32}
        height={4}
        rx={2}
        fill="#b9a56a"
        opacity={0.6}
      />
      {programs.map((program, i) => {
        const x = x0 + i * PITCH;
        const on = touched.has(i);
        return (
          <g key={program.slug}>
            <path
              d={`M${x + 8} ${PAD_Y + 2} H${x + 13} V${BUS_Y}`}
              className="jig-pin fill-none stroke-[1.5]"
              stroke={on ? "var(--color-signal)" : "rgb(242 239 230 / 0.16)"}
            />
            <rect
              x={x - 8}
              y={PAD_Y - 4}
              width={16}
              height={11}
              rx={2}
              className="jig-pad"
              fill={on ? "var(--color-signal)" : "#b9a56a"}
            />
            <text
              x={x}
              y={PAD_Y + 24}
              textAnchor="middle"
              className="fill-[var(--color-dot)] font-mono text-[12px]"
              opacity={on ? 1 : 0.55}
            >
              {programLabel(program.no)}
            </text>
          </g>
        );
      })}
      {/* The probe plate: keyed on the probe, so each choice lifts it and brings it down again. */}
      <g key={probe.id} className="jig-plate">
        <rect
          x={10}
          y={PLATE_Y - 16}
          width={width - 20}
          height={18}
          rx={4}
          fill="#3a3b3d"
          stroke="rgb(242 239 230 / 0.18)"
        />
        <text
          x={18}
          y={PLATE_Y - 3.5}
          className="fill-[var(--color-dot)] font-mono text-[12px] tracking-[0.08em] uppercase"
        >
          {probe.name}
        </text>
        {programs.map((program, i) => {
          const x = x0 + i * PITCH;
          const on = touched.has(i);
          return (
            <g key={program.slug}>
              <line
                x1={x}
                y1={PLATE_Y + 2}
                x2={x}
                y2={on ? PAD_Y - 6 : PAD_Y - 30}
                className="jig-pin stroke-[3]"
                stroke={on ? "var(--color-signal)" : "rgb(242 239 230 / 0.35)"}
                strokeLinecap="round"
              />
              <circle
                cx={x}
                cy={PLATE_Y + 8}
                r={4}
                className="jig-pin"
                fill={on ? "var(--color-signal)" : "rgb(242 239 230 / 0.12)"}
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/**
 * The skills jig: pick a skill's probe and it comes down on a board with one
 * pad per program; the pads whose program's stack lists that skill make
 * contact and light. The probes are native radios, one tab stop with
 * arrows between them, a tap on a finger; the board itself takes no input,
 * so a swipe over it scrolls. The plate's press is one CSS animation; at
 * rest nothing runs.
 */
export function SkillsJig({ jig }: { jig: Jig }) {
  const name = React.useId();
  const probes = jig.banks.flatMap((bank) => bank.probes);
  const [chosen, setChosen] = React.useState(jig.first);
  const probe = probes.find((p) => p.id === chosen) ?? probes[0];
  if (!probe) return null;
  const hits = probe.contacts.flatMap((i) => {
    const program = jig.programs[i];
    return program ? [program] : [];
  });

  return (
    <section
      data-print="hide"
      data-skills-jig
      aria-labelledby={`${name}-title`}
      className="mx-auto mt-section max-w-[96rem] px-gutter"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-3">
        <h2 id={`${name}-title`} className="grid gap-2">
          <span className="label">Test jig, skills against the catalogue</span>
          <span className="text-h3">Probe a skill</span>
        </h2>
        <p className="max-w-[48ch] text-sm text-soft">
          Each probe is a skill from the sheet. Lowered onto the board, it makes
          contact with every program whose stack lists it.
        </p>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <div className="jig sticky top-0 z-10 rounded-[14px] p-4 sm:p-7 lg:top-6">
          <Fixture probe={probe} programs={jig.programs} />
          <div
            aria-live="polite"
            className="mt-4 border-t border-dot/15 pt-4 text-dot"
          >
            <p className="flex min-h-[3.25rem] flex-wrap content-start items-baseline justify-between gap-x-4 gap-y-1 font-mono text-label tracking-[0.06em] uppercase sm:min-h-0">
              <span>
                <span className="text-dot/70">Probe </span>
                {probe.name}
              </span>
              <span
                className={
                  probe.contacts.length > 0 ? "text-signal" : "text-dot/70"
                }
              >
                {contactLine(probe, jig.programs.length)}
              </span>
            </p>
            {/* Always there, as tall as the longest list on a phone: the probes under the
                fixture must not move when the choice lights other programs. */}
            <ul className="mt-3 flex min-h-[8.75rem] flex-wrap content-start gap-x-4 gap-y-1 min-[22.5rem]:min-h-[5.75rem] sm:min-h-11">
              {hits.map((program) => (
                <li key={program.slug}>
                  <Link
                    href={`/projects/${program.slug}`}
                    className="inline-flex min-h-11 items-center gap-2 underline decoration-dot/40 underline-offset-[0.2em] fine:hover:decoration-signal"
                  >
                    <span className="font-mono text-label text-dot/70">
                      {programLabel(program.no)}
                    </span>
                    {program.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <fieldset className="grid content-start gap-4">
          <legend className="sr-only">Probes, one per skill</legend>
          {jig.banks.map((bank) => (
            <div key={bank.id} className="grid gap-2">
              <p aria-hidden className="label">
                {bank.title}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {bank.probes.map((p) => (
                  <label
                    key={p.id}
                    data-pressed={p.id === probe.id ? "" : undefined}
                    className="jig-probe hw-key relative inline-flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
                  >
                    <input
                      type="radio"
                      name={name}
                      value={p.id}
                      checked={p.id === probe.id}
                      onChange={() => {
                        setChosen(p.id);
                        unitSound("key");
                      }}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className="led"
                      data-on={p.id === probe.id ? "" : undefined}
                    />
                    <span>
                      <span className="sr-only">{bank.title}: </span>
                      {p.name}
                    </span>
                    <span className="font-mono text-label text-faint">
                      {p.contacts.length}
                      <span className="sr-only"> programs</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
      </div>
    </section>
  );
}
