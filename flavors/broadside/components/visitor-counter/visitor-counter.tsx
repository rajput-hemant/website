"use client";

import dynamic from "next/dynamic";
import { usePrefs } from "@/flavors/broadside/lib/prefs-store";

import {
  useVisitorCount,
  visitorNumberFormat,
} from "@/components/semantic/visitor-count/use-visitor-count";

const AnimatedCount = dynamic(
  () =>
    import("@/components/semantic/visitor-count/animated-count").then(
      (mod) => mod.AnimatedCount
    ),
  { ssr: false }
);

/** "Readers so far 012,408": one per visit so far. Nothing renders when the counter is off. */
export function VisitorCounter({ enabled }: { enabled: boolean }) {
  const count = useVisitorCount(enabled);
  const { motion } = usePrefs();
  if (count.status === "off") return null;
  return (
    <span className="inline-flex min-w-[20ch] items-baseline gap-2 text-sm tabular-nums">
      <span aria-hidden>Readers so far</span>
      {count.status === "ready" && (
        <>
          <span className="sr-only">
            {visitorNumberFormat.format(count.visitors)}{" "}
            {count.visitors === 1 ? "visitor" : "visitors"}
          </span>
          <span aria-hidden className="whitespace-nowrap text-inherit">
            <AnimatedCount
              from={count.previous ?? 0}
              to={count.visitors}
              animated={motion}
            />
          </span>
        </>
      )}
    </span>
  );
}
