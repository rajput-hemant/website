"use client";

import * as React from "react";
import { linkClass } from "@/flavors/lens/components/ui/link-class";
import {
  monthLabel,
  nearestLine,
  stepLine,
  type Scope,
} from "@/flavors/lens/lib/spectroscope";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

import { updateCategoryLabels } from "@/lib/data/labels";
import { formatDate, formatShortDate } from "@/lib/format";
import { hrefProps } from "@/lib/safe-href";

import { useScrub } from "./use-scrub";

/** The present's triplet: three lines this far apart, as a share of the band. */
const SPLIT = 0.007;

/**
 * The spectroscope: the log as an emission spectrum, a line at each
 * entry's date from violet (the first) to red (today), and what is in
 * focus now a bright triplet at the red end. The crosshair is a native
 * range laid over the band, for keys and screen readers: the arrows step
 * from line to line, Home and End go to the ends. A pointer goes through
 * `useScrub` on the band: a mouse or pen from the press on, a finger once
 * its move is sideways or on a tap, so an upright swipe scrolls. The
 * reading under the band names the line nearest the crosshair. Nothing
 * runs at rest.
 */
export function Spectroscope({ scope }: { scope: Scope }) {
  const [month, setMonth] = React.useState(scope.to);
  const id = React.useId();
  const index = nearestLine(scope, month);
  const line = scope.lines[index];
  const years: number[] = [];
  for (let y = Math.ceil(scope.from / 12); y <= Math.floor(scope.to / 12); y++)
    years.push(y);

  const reading = line
    ? line.kind === "now"
      ? `${monthLabel(month)}: the present, ${line.items.length} things in focus`
      : `${monthLabel(month)}: ${line.entry.text}`
    : monthLabel(month);

  // The crosshair is a 2px thumb: its travel starts and ends 1px in.
  const scrub = useScrub(
    (t) => setMonth(scope.from + Math.round(t * (scope.to - scope.from))),
    1
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const dir =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? -1
          : 0;
    if (dir === 0) return;
    e.preventDefault();
    setMonth((m) => stepLine(scope, m, dir));
  };

  return (
    <figure className="scope m-0">
      <div className="scope-eyepiece">
        <div className="scope-band" {...scrub}>
          {scope.lines.map((l, i) =>
            l.kind === "now" ? (
              l.items.map((item, k) => (
                <span
                  key={`${l.id}-${k}`}
                  aria-hidden
                  className={cn("scope-line is-now", i === index && "is-read")}
                  style={cssVars({
                    "--at": `${((l.at - SPLIT * (l.items.length - 1 - k)) * 100).toFixed(2)}%`,
                    "--c": l.color,
                  })}
                />
              ))
            ) : (
              <span
                key={l.id}
                aria-hidden
                className={cn("scope-line", i === index && "is-read")}
                style={cssVars({
                  "--at": `${(l.at * 100).toFixed(2)}%`,
                  "--c": l.color,
                })}
              />
            )
          )}
          <input
            id={`${id}-cross`}
            type="range"
            min={scope.from}
            max={scope.to}
            step={1}
            value={month}
            onChange={(e) => setMonth(Number(e.currentTarget.value))}
            onKeyDown={onKeyDown}
            aria-label="Move the crosshair"
            aria-valuetext={reading}
            aria-describedby={`${id}-keys`}
            className="scope-range"
          />
        </div>
        <ol aria-hidden className="scope-scale">
          {years.map((y) => (
            <li
              key={y}
              style={cssVars({
                "--at": `${(4 + ((y * 12 - scope.from) / Math.max(1, scope.to - scope.from)) * 92).toFixed(2)}%`,
              })}
              className="micro"
            >
              {y}
            </li>
          ))}
        </ol>
      </div>
      <p id={`${id}-keys`} className="sr-only">
        The arrow keys step from line to line; Home and End go to the first
        entry and to now.
      </p>
      <figcaption aria-live="polite" className="scope-reading">
        {line ? (
          line.kind === "now" ? (
            <>
              <p className="micro">
                <span className="text-ink">The present</span> · a triplet at{" "}
                {line.nm} nm · updated {formatDate(line.updatedAt)}
              </p>
              <ol className="mt-3 grid gap-1.5">
                {line.items.map((item, k) => (
                  <li
                    key={item.text}
                    className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline"
                  >
                    <span className="micro text-ink">0{k + 1}</span>
                    <span className="text-lead">
                      {item.link ? (
                        <a {...hrefProps(item.link)} className={linkClass}>
                          {item.text}
                        </a>
                      ) : (
                        item.text
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <>
              <p className="micro">
                <span className="text-ink">
                  {formatShortDate(line.entry.date)}{" "}
                  {line.entry.date.slice(0, 4)}
                </span>{" "}
                · {updateCategoryLabels[line.entry.category]} · {line.nm} nm
              </p>
              <p className="mt-3 max-w-[52ch] text-lead">
                {line.entry.link ? (
                  <a {...hrefProps(line.entry.link)} className={linkClass}>
                    {line.entry.text}
                  </a>
                ) : (
                  line.entry.text
                )}
              </p>
              <p className="mt-2 text-sm">
                <a
                  href={`#log-${line.entry.date.slice(0, 4)}`}
                  className={linkClass}
                >
                  In the log, {line.entry.date.slice(0, 4)}
                </a>
              </p>
            </>
          )
        ) : null}
      </figcaption>
    </figure>
  );
}
