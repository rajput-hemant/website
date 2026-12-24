"use client";

import * as React from "react";
import Link from "next/link";
import {
  contactLine,
  padLine,
  type Jig,
  type Probe,
} from "@/flavors/device/lib/jig";
import { programLabel } from "@/flavors/device/lib/product";
import { unitSound } from "@/flavors/device/lib/sound/voices";

const PITCH = 44;
const PAD_Y = 112;
const PLATE_Y = 24;
const BUS_Y = 152;
const HEIGHT = 168;

/** What the reader is testing: a skill's probe, or one program's pad. */
type Test = { kind: "probe"; id: string } | { kind: "pad"; index: number };

const fixtureWidth = (count: number) => Math.max(count * PITCH + 24, 240);
const padX = (count: number, i: number) =>
  (fixtureWidth(count) - (count - 1) * PITCH) / 2 + i * PITCH;

/**
 * The board and the probe plate. With a probe chosen the plate comes down
 * and its pins touch the pads whose program lists the skill; with a pad
 * pressed the plate stands up off the board and only that pad, its trace
 * and the bus are live, while the probes it answers light in the banks.
 */
function Fixture({
  probe,
  pad,
  programs,
}: {
  probe: Probe | null;
  pad: number | null;
  programs: Jig["programs"];
}) {
  const width = fixtureWidth(programs.length);
  const x0 = padX(programs.length, 0);
  // Lit pads and traces; pins down on the board (none with a pad pressed).
  const touched = new Set(probe?.contacts ?? (pad === null ? [] : [pad]));
  const down = new Set(probe?.contacts ?? []);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${HEIGHT}`}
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
        fill={pad === null ? "#b9a56a" : "var(--color-signal)"}
        opacity={pad === null ? 0.6 : 0.85}
        className="jig-pad"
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
            {pad === i ? (
              <rect
                x={x - 13}
                y={PAD_Y - 9}
                width={26}
                height={21}
                rx={4}
                className="jig-ring fill-none stroke-[1.5]"
                stroke="var(--color-signal)"
              />
            ) : null}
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
      {/* The probe plate: keyed on the test, so each choice lifts it and brings it down
          again; a pressed pad stands it up off the board. */}
      <g
        key={probe ? probe.id : `pad-${pad ?? 0}`}
        className={probe ? "jig-plate" : "jig-plate jig-plate-up"}
      >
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
          {probe
            ? probe.name
            : `Pad ${programLabel(programs[pad ?? 0]?.no ?? 1)}, reading back`}
        </text>
        {programs.map((program, i) => {
          const x = x0 + i * PITCH;
          const on = down.has(i);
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
 * The skills jig, worked both ways. Pick a skill's probe and it comes down
 * on a board with one pad per program: the pads whose program's stack lists
 * that skill make contact and light. Or press a program's pad: the plate
 * stands up and every probe that program's stack lists lights in the banks,
 * the others dim. Probes and pads are native radios (one tab stop each,
 * arrows between them, a tap on a finger); the board takes no other input,
 * so a swipe over it scrolls. Skills that no program's stack lists are not
 * probes reading zero: they are named off the board, as used outside these
 * programs. The plate's press is one CSS animation; at rest nothing runs.
 */
export function SkillsJig({ jig }: { jig: Jig }) {
  const name = React.useId();
  const probes = jig.banks.flatMap((bank) => bank.probes);
  const [test, setTest] = React.useState<Test>({
    kind: "probe",
    id: jig.first,
  });
  const pad =
    test.kind === "pad" && jig.programs[test.index] ? test.index : null;
  const padProgram = pad === null ? null : (jig.programs[pad] ?? null);
  const probe =
    padProgram === null
      ? (probes.find((p) => test.kind === "probe" && p.id === test.id) ??
        probes[0] ??
        null)
      : null;
  if (!probe && !padProgram) return null;
  const answering = new Set(padProgram?.parts ?? []);
  const hits = probe
    ? probe.contacts.flatMap((i) => {
        const program = jig.programs[i];
        return program ? [program] : [];
      })
    : padProgram
      ? [padProgram]
      : [];
  const count = jig.programs.length;
  const width = fixtureWidth(count);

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
          <span className="text-h3">Probe a skill, or press a pad</span>
        </h2>
        <p className="max-w-[52ch] text-sm text-soft">
          Each probe is a skill from the sheet; lowered onto the board, it makes
          contact with every program whose stack lists it. Press a
          program&rsquo;s pad and the probes its stack lists answer.
        </p>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <div className="jig sticky top-0 z-10 rounded-[14px] p-4 sm:p-7 lg:top-6">
          <fieldset className="relative">
            <legend className="sr-only">Pads, one per program</legend>
            <Fixture probe={probe} pad={pad} programs={jig.programs} />
            {jig.programs.map((program, i) => {
              const x = padX(count, i);
              const on = pad === i;
              return (
                <label
                  key={program.slug}
                  data-jig-pad
                  data-pressed={on ? "" : undefined}
                  style={{
                    left: `${((x - PITCH / 2) / width) * 100}%`,
                    width: `${(PITCH / width) * 100}%`,
                    top: `${((PAD_Y - 12) / HEIGHT) * 100}%`,
                    bottom: 0,
                  }}
                  className="jig-pad-key absolute cursor-pointer rounded-[6px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-0 has-[:focus-visible]:outline-focus"
                >
                  <input
                    type="radio"
                    name={`${name}-pad`}
                    value={program.slug}
                    checked={on}
                    onChange={() => {
                      setTest({ kind: "pad", index: i });
                      unitSound("key");
                    }}
                    className="sr-only"
                  />
                  <span className="sr-only">
                    {programLabel(program.no)}, {program.name}
                  </span>
                </label>
              );
            })}
          </fieldset>
          <div
            aria-live="polite"
            className="mt-4 border-t border-dot/15 pt-4 text-dot"
          >
            <p className="flex min-h-[3.25rem] flex-wrap content-start items-baseline justify-between gap-x-4 gap-y-1 font-mono text-label tracking-[0.06em] uppercase sm:min-h-0">
              <span>
                <span className="text-dot/70">{probe ? "Probe " : "Pad "}</span>
                {probe ? probe.name : programLabel(padProgram?.no ?? 1)}
              </span>
              <span className="text-signal">
                {probe
                  ? contactLine(probe, count)
                  : padProgram
                    ? padLine(padProgram)
                    : null}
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
        <div className="grid content-start gap-6">
          <fieldset data-probes className="grid content-start gap-4">
            <legend className="sr-only">Probes, one per skill</legend>
            {jig.banks.map((bank) => (
              <div key={bank.id} className="grid gap-2">
                <p aria-hidden className="label">
                  {bank.title}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {bank.probes.map((p) => {
                    const chosen = probe?.id === p.id;
                    const lit = chosen || answering.has(p.id);
                    return (
                      <label
                        key={p.id}
                        data-pressed={chosen ? "" : undefined}
                        data-answer={
                          padProgram ? (lit ? "on" : "off") : undefined
                        }
                        className="jig-probe hw-key relative inline-flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
                      >
                        <input
                          type="radio"
                          name={name}
                          value={p.id}
                          checked={chosen}
                          onChange={() => {
                            setTest({ kind: "probe", id: p.id });
                            unitSound("key");
                          }}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className="led"
                          data-on={lit ? "" : undefined}
                        />
                        <span>
                          <span className="sr-only">{bank.title}: </span>
                          {p.name}
                        </span>
                        <span className="font-mono text-label text-faint">
                          {p.contacts.length}
                          <span className="sr-only">
                            {p.contacts.length === 1 ? " program" : " programs"}
                            {padProgram && lit
                              ? `, listed by ${programLabel(padProgram.no)}`
                              : ""}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </fieldset>
          {jig.offBoard.length > 0 ? (
            <div
              data-off-board
              className="grid gap-2 border-t border-line pt-4"
            >
              <p className="label">Off the board</p>
              <p className="max-w-[60ch] text-sm text-soft">
                Also on the sheet, and used outside these programs: no
                catalogued program&rsquo;s stack lists them, so there is no pad
                for a probe to reach.
              </p>
              <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
                {jig.offBoard.map((group) => (
                  <div key={group.id} className="contents">
                    <dt className="font-mono text-label tracking-[0.06em] text-faint uppercase sm:pt-0.5">
                      {group.title}
                    </dt>
                    <dd className="mb-2 text-soft sm:mb-0">
                      {group.names.join(", ")}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
