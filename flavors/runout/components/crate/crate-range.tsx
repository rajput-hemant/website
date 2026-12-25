"use client";

import {
  useRangeScrub,
  valueAt,
} from "@/components/semantic/showcase/use-range-scrub";

/**
 * The crate's dig range. The dig layer (`crate-dig.tsx`) owns its value
 * and listens for `input`; this only keeps a finger from jumping it: the
 * track takes the pointer, and a finger acts on a tap or a sideways drag,
 * so a swipe up or down that starts on it scrolls the page. The input
 * itself keeps the keys and assistive tech.
 */
export function CrateRange({
  count,
  valueText,
}: {
  count: number;
  valueText: string;
}) {
  const max = Math.max(1, count);
  const scrub = useRangeScrub({
    onScrub: (share) => {
      const input =
        document.querySelector<HTMLInputElement>(".crate-dig input");
      const next = String(valueAt(share, 1, max));
      if (!input || input.value === next) return;
      input.value = next;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
  });
  return (
    <label className="crate-dig">
      <span className="sr-only">Dig through the crate</span>
      <span className="crate-track" {...scrub}>
        <input
          type="range"
          min={1}
          max={max}
          step={1}
          defaultValue={1}
          aria-valuetext={valueText}
        />
      </span>
    </label>
  );
}
