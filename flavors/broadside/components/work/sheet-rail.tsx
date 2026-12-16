"use client";

import * as React from "react";
import { pad2 } from "@/flavors/broadside/lib/plates";
import { cn } from "@/flavors/broadside/lib/utils";

export type RailSection = { id: string; label: string };

/**
 * The case study's "On this sheet" rail. The section being read is marked
 * (`aria-current="location"`, a lime number and a rule that runs in), from
 * an IntersectionObserver on each section's heading, so nothing runs while
 * the page is still. Without JavaScript it is a plain list of anchors.
 */
export function SheetRail({ sections }: { sections: readonly RailSection[] }) {
  const [current, setCurrent] = React.useState<string | null>(null);

  React.useEffect(() => {
    const targets = sections
      .map((section) => document.getElementById(section.id))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;
    // A band a little above the middle of the viewport: a heading crossing it is the one being read.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        }
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    for (const target of targets) observer.observe(target);
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav
      aria-labelledby="rail-heading"
      className="lg:sticky lg:top-24 lg:col-span-3 lg:self-start"
    >
      <h2 id="rail-heading" className="border-t-2 border-ink pt-4 meta">
        On this sheet
      </h2>
      <ol className="mt-3">
        {sections.map((section, i) => {
          const here = current === section.id;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={here ? "location" : undefined}
                className="group relative flex min-h-11 items-baseline gap-4 border-b border-line py-2.5 text-lead font-semibold transition-colors duration-(--duration-ui) fine:hover:text-signal-ink"
              >
                <span
                  aria-hidden
                  className={cn(
                    "w-6 meta transition-colors duration-(--duration-ui)",
                    here && "text-signal-ink"
                  )}
                >
                  {pad2(i + 1)}
                </span>
                {section.label}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-0 -bottom-px h-0.5 origin-left bg-signal-ink transition-[scale] duration-500 ease-out",
                    here ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
