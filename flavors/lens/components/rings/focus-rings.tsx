"use client";

import { pad2 } from "@/flavors/lens/lib/optics";
import { cssVars } from "@/flavors/lens/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

type Group = { id: string; title: string; items: readonly string[] };

/** Pixels an engraved line takes round the drum (1.75rem). */
const ITEM = 28;
/** At least this many slots round a drum, so a short group still reads as a ring. */
const SLOTS = 10;

/**
 * The tools as the rings of a lens barrel: one drum per group, its tools
 * engraved round it, turned by dragging up or down (a finger drags
 * sideways, or taps the knurls at its foot) or with the arrow keys on its
 * range. The index line marks the
 * tool being read. Every tool is in the page as text either way.
 */
export function FocusRings({ groups }: { groups: readonly Group[] }) {
  return (
    <div className="rings">
      {groups.map((group, i) => (
        <Ring key={group.id} group={group} n={i + 1} />
      ))}
    </div>
  );
}

function Ring({ group, n }: { group: Group; n: number }) {
  const count = group.items.length;
  const slots = Math.max(SLOTS, count);
  const radius = ITEM / (2 * Math.tan(Math.PI / slots));
  const { value, dragging, setValue, surfaceRef, inputProps } = useDragValue({
    min: 0,
    max: Math.max(0, count - 1),
    step: 1,
    defaultValue: 0,
    axis: "y",
    span: Math.max(120, count * ITEM),
  });
  const read = group.items[value] ?? "";
  return (
    <section
      aria-labelledby={`ring-${group.id}`}
      className="ring"
      data-dragging={dragging ? "" : undefined}
    >
      <header className="ring-head">
        <h3 id={`ring-${group.id}`} className="text-[1.0625rem]">
          {group.title}
        </h3>
        <span aria-hidden className="micro">
          R{pad2(n)}
        </span>
      </header>
      <div ref={surfaceRef} className="ring-drum">
        <ul
          className="ring-items"
          style={cssVars({
            "--turn": String(value),
            "--step": `${(360 / slots).toFixed(4)}deg`,
            "--r": `${radius.toFixed(2)}px`,
          })}
        >
          {group.items.map((item, i) => (
            <li
              key={item}
              className="ring-item"
              data-read={i === value ? "" : undefined}
              style={cssVars({ "--i": String(i) })}
            >
              {item}
            </li>
          ))}
        </ul>
        <span aria-hidden className="ring-index" />
      </div>
      <div className="ring-foot">
        <span className="micro">
          {pad2(value + 1)} / {pad2(count)}
        </span>
        {/* Visible knurls for a finger: the range below is the keyboard's. */}
        <span className="ring-steps">
          <button
            type="button"
            tabIndex={-1}
            className="ring-step"
            disabled={value <= 0}
            onClick={() => setValue(value - 1)}
          >
            <span aria-hidden>↑</span>
            <span className="sr-only">Previous {group.title} tool</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            className="ring-step"
            disabled={value >= count - 1}
            onClick={() => setValue(value + 1)}
          >
            <span aria-hidden>↓</span>
            <span className="sr-only">Next {group.title} tool</span>
          </button>
        </span>
        <label className="sr-only">
          Turn the {group.title} ring
          <input {...inputProps} type="range" aria-valuetext={read} />
        </label>
      </div>
    </section>
  );
}
