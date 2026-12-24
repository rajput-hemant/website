"use client";

import * as React from "react";
import { onPageHover, pageHover } from "@/flavors/benchlight/lib/neon/hover";
import {
  isLit,
  onPower,
  power,
  setPower,
  throwSwitch,
  type Power,
} from "@/flavors/benchlight/lib/neon/power";
import { cn } from "@/flavors/benchlight/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

import { bindSwitch } from "./stage-switch";

const subscribePower = (listener: () => void) => onPower(listener);
const subscribeHover = (listener: () => void) => onPageHover(listener);
const serverPower = (): Power => "auto";
const serverHover = () => -1;

/** The switch's state and the bench's light, for the page's own controls. */
export function useBenchLight() {
  const p = React.useSyncExternalStore(subscribePower, power, serverPower);
  const hovered = React.useSyncExternalStore(
    subscribeHover,
    pageHover,
    serverHover
  );
  const night = useRootData("theme", "light") === "dark";
  return { power: p, lit: isLit(p, hovered >= 0, night) };
}

/**
 * Writes the switch onto its stage (`data-power`), so the drawn bench
 * lights as the live one does; makes the stage itself the switch (a click
 * or a still tap throws it, live or drawn); and puts the switch back to
 * "auto" when the page goes: a thrown switch never follows a navigation.
 */
export function PowerState({ clickable = true }: { clickable?: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const { power: p } = useBenchLight();
  React.useEffect(() => {
    const stage = ref.current?.closest<HTMLElement>(".bn-stage");
    if (stage) stage.dataset.power = p;
  }, [p]);
  React.useEffect(() => {
    const stage = ref.current?.closest<HTMLElement>(".bn-stage");
    const unbind = stage && clickable ? bindSwitch(stage) : () => {};
    return () => {
      unbind();
      setPower("auto");
    };
  }, [clickable]);
  return <span ref={ref} hidden />;
}

/**
 * The transformer's switch, for the keyboard and for anyone who would
 * rather not click the bench: pressed while the sign on the bench is lit.
 */
export function PowerSwitch({ className }: { className?: string }) {
  const { lit } = useBenchLight();
  return (
    <button
      type="button"
      aria-pressed={lit}
      data-voice={lit ? "lamp" : "strike"}
      onClick={throwSwitch}
      className={cn(
        "bn-switch press inline-flex min-h-11 items-center gap-2.5 font-sans text-sm text-ink",
        className
      )}
    >
      <span aria-hidden className="bn-switch-lever" />
      <span>Light the sign</span>
    </button>
  );
}
