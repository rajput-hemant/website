"use client";

import * as React from "react";
import Link from "next/link";
import type { QualificationGroup } from "@/flavors/mission/lib/qualifications";

import { pad2 } from "@/lib/pad2";

/**
 * Qualifications as an instrument panel of lamps: one per system, lit when
 * a mission or a phase flew it. Pointing at a lit lamp, focusing it or
 * pressing it reads out where it flew, with links; an unlit lamp is
 * qualified but not yet flown. The readout is a live region.
 */
export function QualificationPanel({
  groups,
}: {
  groups: QualificationGroup[];
}) {
  const [pick, setPick] = React.useState<string | null>(null);
  const all = groups.flatMap((g) => g.items);
  const picked = all.find((item) => item.name === pick) ?? null;
  const lit = all.filter((item) => item.uses.length > 0).length;
  const readoutId = React.useId();

  return (
    <div className="quals">
      <p className="label text-ink-soft">
        <b className="font-semibold text-signal">{lit}</b> of {all.length}{" "}
        systems flown<span data-print="hide"> · point at a lit lamp</span>
      </p>
      <dl className="quals-panel">
        {groups.map((group, g) => (
          <div key={group.id} className="quals-row">
            <dt>
              <span className="label font-semibold text-signal">
                SYS-{pad2(g + 1)}
              </span>
              {group.title}
            </dt>
            <dd>
              <ul>
                {group.items.map((item) =>
                  item.uses.length > 0 ? (
                    <li key={item.name}>
                      <button
                        type="button"
                        className="lamp"
                        data-lit=""
                        aria-pressed={pick === item.name}
                        aria-controls={readoutId}
                        onPointerEnter={(e) => {
                          if (e.pointerType === "mouse") setPick(item.name);
                        }}
                        onFocus={() => setPick(item.name)}
                        onClick={() => setPick(item.name)}
                      >
                        <i aria-hidden />
                        {item.name}
                        <span className="sr-only">
                          , flown {item.uses.length} times
                        </span>
                      </button>
                    </li>
                  ) : (
                    <li key={item.name}>
                      <span className="lamp">
                        <i aria-hidden />
                        {item.name}
                      </span>
                    </li>
                  )
                )}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
      <div
        id={readoutId}
        aria-live="polite"
        data-print="hide"
        className="quals-readout"
      >
        {picked ? (
          <p>
            <b>{picked.name}</b> flew on{" "}
            {picked.uses.map((use, i) => (
              <React.Fragment key={use.href}>
                {i > 0 ? ", " : null}
                <Link href={use.href} className="rule-link">
                  {use.code ? `${use.code} ` : null}
                  {use.name}
                </Link>
              </React.Fragment>
            ))}
            .
          </p>
        ) : (
          <p className="text-ink-soft">
            Readout: choose a lit system to see the missions and phases that
            flew it.
          </p>
        )}
      </div>
    </div>
  );
}
