import * as React from "react";
import type { SpectrumLine } from "@/flavors/lens/lib/spectrum";

/**
 * A project's spectrum drawn as a spectroscope shows one: a faint band of
 * the visible colours and, over it, one bright line per tool in the stack
 * (`spectrumLines`), the first listed strongest. Decorative: the caller
 * says what it encodes, and the stack is listed in the page as text.
 */
export function Spectrum({
  lines,
  className,
}: {
  lines: readonly SpectrumLine[];
  className?: string;
}) {
  const id = React.useId();
  return (
    <svg
      viewBox="0 0 100 20"
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={`${id}-band`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7a00ff" />
          <stop offset="0.18" stopColor="#0047ff" />
          <stop offset="0.36" stopColor="#00d4ff" />
          <stop offset="0.5" stopColor="#00ff40" />
          <stop offset="0.66" stopColor="#f0ff00" />
          <stop offset="0.82" stopColor="#ff8a00" />
          <stop offset="1" stopColor="#ff0000" />
        </linearGradient>
      </defs>
      <rect
        className="spectrum-band"
        x="0"
        y="0"
        width="100"
        height="20"
        fill={`url(#${id}-band)`}
      />
      {lines.map((line) => (
        <rect
          key={line.name}
          x={(line.at * 100 - (line.weight > 0.7 ? 0.45 : 0.3)).toFixed(2)}
          y="0"
          width={line.weight > 0.7 ? 0.9 : 0.6}
          height="20"
          fill={line.color}
          opacity={(0.55 + line.weight * 0.45).toFixed(2)}
          className="spectrum-line"
        />
      ))}
    </svg>
  );
}

/**
 * The project page's spectrum, at full width: the strip, each tool's name
 * under its line, and a caption saying what it encodes. The names repeat
 * the stack listed on the rail, so they are hidden from assistive tech;
 * the caption is not.
 */
export function SpectrumFigure({
  lines,
  className,
}: {
  lines: readonly SpectrumLine[];
  className?: string;
}) {
  if (lines.length === 0) return null;
  return (
    <figure className={className}>
      <div className="spectrum-figure">
        <Spectrum lines={lines} className="spectrum-strip" />
        <ul aria-hidden className="spectrum-names">
          {lines.map((line) => (
            <li
              key={line.name}
              style={{ left: `${(line.at * 100).toFixed(2)}%` }}
              className="micro normal-case"
            >
              <span>{line.name}</span>
            </li>
          ))}
        </ul>
      </div>
      {/* On a phone the names cannot hang from their lines, so a key
          follows the strip instead: violet to red, as the lines run. */}
      <ol aria-hidden className="spectrum-key">
        {[...lines]
          .sort((a, b) => a.at - b.at)
          .map((line) => (
            <li key={line.name}>
              <span
                className="spectrum-swatch"
                style={{ background: line.color }}
              />
              <span className="min-w-0 truncate">{line.name}</span>
              <span className="figure text-faint">{line.nm} nm</span>
            </li>
          ))}
      </ol>
      <figcaption className="mt-3 micro">
        <span className="text-ink">Spectrum</span> · one line per tool in its
        stack ({lines.length}), where the name falls between 400 and 680 nm; the
        first listed burns brightest
      </figcaption>
    </figure>
  );
}
