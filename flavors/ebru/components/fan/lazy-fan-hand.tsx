"use client";

import dynamic from "next/dynamic";

import { useIdleReady } from "@/components/semantic/use-idle-ready";

const FanHand = dynamic(() => import("./fan-hand").then((mod) => mod.FanHand), {
  ssr: false,
});

/**
 * The hand that works the fan, loaded once the browser is idle so none of
 * it is in the page's first chunks. Its row keeps its height meanwhile.
 */
export function LazyFanHand({
  count,
  spread,
}: {
  count: number;
  spread: number;
}) {
  const ready = useIdleReady();
  return (
    <div className="eb-fan-controls" data-print="hide">
      {ready && count > 0 ? <FanHand count={count} spread={spread} /> : null}
    </div>
  );
}
