"use client";

import * as React from "react";
import { eastingOf, monthLabel } from "@/flavors/survey/lib/relief";

import {
  useRangeScrub,
  valueAt,
} from "@/components/semantic/showcase/use-range-scrub";

type Span = { company: string; start: number; end: number };

function isSpan(value: unknown): value is Span {
  if (typeof value !== "object" || value === null) return false;
  const v: Record<string, unknown> = { ...value };
  return (
    typeof v.company === "string" &&
    typeof v.start === "number" &&
    typeof v.end === "number"
  );
}

const monthOf = (iso: string) => {
  const [y = 0, m = 1] = iso.split("-").map(Number);
  return y * 12 + m - 1;
};

/**
 * The revision scrubber on /now: a range of months from the first survey to
 * this edition. Moving it draws the revision line on the band at that month
 * and veils the ground surveyed after it, says which roles were running
 * then, and marks every logged revision made after it as not yet made. It
 * reads only dates the page already shows.
 */
export function RevisionScrubber({ host }: { host: HTMLElement }) {
  const [setup] = React.useState(() => {
    let roles: Span[] = [];
    try {
      const parsed: unknown = JSON.parse(host.dataset.roles ?? "[]");
      roles = Array.isArray(parsed) ? parsed.filter(isSpan) : [];
    } catch {
      roles = [];
    }
    return {
      roles,
      from: Number(host.dataset.from ?? 0),
      today: Number(host.dataset.today ?? 0),
      yearW: Number(host.dataset.yearw ?? 1),
    };
  });
  const [month, setMonth] = React.useState(setup.today);
  const id = React.useId();
  const running = setup.roles.filter((r) => r.start <= month && month < r.end);
  // The range's own pointer input is off: a finger moves it only on a tap or
  // a sideways drag, so a scroll swipe that starts on it scrolls.
  const scrub = useRangeScrub({
    onScrub: (share) =>
      setMonth(valueAt(share, setup.from * 12, setup.today, 1)),
  });

  React.useEffect(() => {
    const frame = { from: setup.from, yearW: setup.yearW };
    const x = eastingOf(frame, month + 1);
    const veil = document.querySelector("[data-revision-veil]");
    veil?.setAttribute("transform", `translate(${x.toFixed(1)} 0)`);
    const label = veil?.querySelector("[data-revision-month]");
    if (label) {
      // West of the line, or east of it near the west neat line.
      const west = x > 160;
      label.textContent = monthLabel(month);
      label.setAttribute("x", west ? "-6" : "6");
      label.setAttribute("text-anchor", west ? "end" : "start");
    }
    let after = 0;
    document
      .querySelectorAll<HTMLElement>("#revisions li[data-category]")
      .forEach((row) => {
        const time = row.querySelector("time")?.getAttribute("datetime") ?? "";
        const later = time !== "" && monthOf(time) > month;
        if (later) after++;
        row.toggleAttribute("data-unrevised", later);
      });
    const note = host.querySelector("[data-revision-after]");
    if (note) {
      note.textContent =
        after === 0
          ? "Every logged revision made by then"
          : `${after} logged revision${after === 1 ? "" : "s"} not yet made`;
    }
  }, [month, setup, host]);

  return (
    <div className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
      <label htmlFor={id} className="caps text-ink-soft">
        Survey as at
      </label>
      <div {...scrub} className="flex min-w-0 cursor-pointer touch-pan-y">
        <input
          id={id}
          type="range"
          min={setup.from * 12}
          max={setup.today}
          step={1}
          value={month}
          aria-valuetext={`${monthLabel(month)}, ${running.length} role${running.length === 1 ? "" : "s"} running`}
          onChange={(event) => setMonth(Number(event.currentTarget.value))}
          className="pointer-events-none h-11 w-full min-w-0 accent-revision"
        />
      </div>
      <p className="font-sans font-semibold tracking-[0.08em] text-revision tabular-nums sm:col-start-1">
        {monthLabel(month)}
      </p>
      <p className="font-serif text-ink-soft italic">
        {running.length
          ? `Running then: ${running.map((r) => r.company).join(", ")}. `
          : "No role running then. "}
        <span data-revision-after />
      </p>
    </div>
  );
}
