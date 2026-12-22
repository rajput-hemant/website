import type * as React from "react";
import { cssVars } from "@/flavors/calibre/lib/css-vars";

import { pad2 } from "@/lib/pad2";

/**
 * The register's empty state: the same gem-set bezel as the projects index,
 * every jewel in its setting, and at XII, under the index, a setting with no
 * stone in it. The window shows the movement (stopped); the centre says
 * nothing is set here. Decorative apart from its caption.
 */
export function EmptyRegister({
  count,
  caption,
  children,
}: {
  count: number;
  caption: React.ReactNode;
  /** The movement: the scene slot, server rendered. */
  children: React.ReactNode;
}) {
  const step = 360 / (count + 1);
  return (
    <figure
      data-register
      className="@container/register mx-auto w-full max-w-[min(34rem,calc(100svh-12rem))] min-w-[min(100%,18rem)]"
      style={cssVars({ "--dial": 0, "--step": `${step}deg` })}
    >
      <div className="relative aspect-square w-full">
        <svg
          viewBox="0 0 600 600"
          aria-hidden
          focusable="false"
          className="bezel absolute inset-0 block size-full rounded-full shadow-case"
        >
          <circle className="band" cx="300" cy="300" r="296" />
          <circle className="well" cx="300" cy="300" r="238" />
          {Array.from({ length: 60 }, (_, i) => {
            const a = ((i * 6 - 90) * Math.PI) / 180;
            const r0 = i % 5 === 0 ? 246 : 242;
            return (
              <line
                key={i}
                className="tick"
                x1={300 + Math.cos(a) * r0}
                y1={300 + Math.sin(a) * r0}
                x2={300 + Math.cos(a) * 238}
                y2={300 + Math.sin(a) * 238}
                strokeWidth={i % 5 === 0 ? 2 : 1}
                strokeOpacity={0.6}
              />
            );
          })}
        </svg>
        <div className="absolute inset-[13%] overflow-hidden rounded-full bg-well">
          {children}
        </div>
        <div aria-hidden className="register-ring absolute inset-0">
          <span
            className="register-stone register-empty"
            style={cssVars({ "--i": 0 })}
          />
          {Array.from({ length: count }, (_, i) => (
            <span
              key={i}
              className="register-stone cursor-default"
              style={cssVars({ "--i": i + 1 })}
            >
              <span className="register-gem" data-pip="full">
                {pad2(i + 1)}
              </span>
            </span>
          ))}
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute top-[0.6%] left-1/2 h-[3%] w-[2.2%] -translate-x-1/2 bg-steel [clip-path:polygon(0_0,100%_0,50%_100%)]"
        />
      </div>
      <figcaption className="mt-5 text-center spec">{caption}</figcaption>
    </figure>
  );
}
