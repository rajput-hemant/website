"use client";

import * as React from "react";
import {
  dialFigureNow,
  onDialFigure,
} from "@/flavors/ringdown/lib/harmonograph/dial";
import { plateOf } from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  dampValue,
  ratioValue,
} from "@/flavors/ringdown/lib/harmonograph/space";

/**
 * The caption's line for what the dials set: a found plate by its number
 * and name, else the setting's own numbers. Before the dials are touched
 * it names the plate they start on.
 */
export function DialLine({ start }: { start: string }) {
  const figure = React.useSyncExternalStore(
    onDialFigure,
    dialFigureNow,
    () => null
  );
  if (!figure) return <span className="text-ink">{start}</span>;
  if (figure.index >= 0) {
    return (
      <span className="text-ink">
        Plate {plateOf(figure.index)}
        {figure.name ? `, ${figure.name}` : ""}, found on the dials
      </span>
    );
  }
  return (
    <span className="text-ink">
      Set on the dials: ratio {ratioValue(figure).toFixed(3)}, damping{" "}
      {dampValue(figure).toFixed(3)} a swing
    </span>
  );
}
