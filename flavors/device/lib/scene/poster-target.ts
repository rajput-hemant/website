import { KEYS, type ControlId } from "./model";

/** What a hand can operate on the drawn unit: a control, or the display. */
export type PosterTarget = ControlId | "display";

const CONTROLS: ReadonlyMap<string, PosterTarget> = new Map<
  string,
  PosterTarget
>([
  ["glass", "display"],
  ["dial", "dial"],
  ["enter", "enter"],
  ...KEYS.map((key): [string, PosterTarget] => [`key-${key}`, key]),
]);

/**
 * The control a drawn part stands for, so the poster takes the same presses
 * as the live unit when the scene is off: null for the parts that do
 * nothing. Pure, so the poster marks its parts on the server.
 */
export function posterTarget(partId: string): PosterTarget | null {
  return CONTROLS.get(partId) ?? null;
}
