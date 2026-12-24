"use client";

import * as React from "react";
import {
  isLit,
  onPower,
  power,
  setPower,
  type Power,
} from "@/flavors/benchlight/lib/neon/power";

import { useRootData } from "@/components/semantic/use-root-data";

const subscribe = (listener: () => void) => onPower(listener);
const serverPower = (): Power => "auto";

/**
 * The transformer on a job's page: the big switch that lights the job's
 * sign on the bench and turns the page from one reading to the other. It
 * reads the switch and the night only (a neighbour pointed at tests its
 * own sign on the bench, it does not turn the page), writes the reading
 * on its `.bn-reading` (`data-reading`), and is pressed while the sign
 * is on. Before it runs, the stylesheet picks the reading from the theme,
 * as the switch's "auto" would.
 */
export function Transformer() {
  const ref = React.useRef<HTMLButtonElement>(null);
  const p = React.useSyncExternalStore(subscribe, power, serverPower);
  const night = useRootData("theme", "light") === "dark";
  const on = isLit(p, false, night);
  React.useEffect(() => {
    const reading = ref.current?.closest<HTMLElement>(".bn-reading");
    if (reading) reading.dataset.reading = on ? "on" : "off";
  }, [on]);
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={on}
      aria-describedby="reading-note"
      data-voice={on ? "lamp" : "strike"}
      onClick={() => {
        // Only a throw by hand turns the page with motion; the first paint never does.
        const reading = ref.current?.closest<HTMLElement>(".bn-reading");
        if (reading) reading.dataset.switched = "";
        setPower(on ? "off" : "on");
      }}
      className="bn-transformer"
    >
      <span aria-hidden className="bn-transformer-plate">
        <span className="bn-transformer-mark">On</span>
        <span className="bn-transformer-well">
          <span className="bn-transformer-bat" />
        </span>
        <span className="bn-transformer-mark">Off</span>
      </span>
      <span className="bn-transformer-text">
        <span className="bn-transformer-name">Transformer</span>
        <span className="bn-transformer-state" aria-hidden>
          {on ? "On: what it does" : "Off: how it was made"}
        </span>
      </span>
    </button>
  );
}
