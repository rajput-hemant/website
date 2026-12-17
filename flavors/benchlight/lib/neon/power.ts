import { pageHover } from "./hover";

/**
 * The transformer switch, the page's own state: "auto" lights the page's
 * sign by night and leaves it cold by day; "on" and "off" are the switch
 * thrown by hand (a click on the bench, or its button). It is read by the
 * live bench, the drawn one and the button, and it goes back to "auto"
 * when the page that set it goes.
 */
export type Power = "auto" | "on" | "off";

let current: Power = "auto";
const listeners = new Set<() => void>();

export const power = () => current;

export function setPower(next: Power) {
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}

export function onPower(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Whether a sign is lit: one the page points at is fired up on the bench
 * (a test, by day or night) unless the switch is off; otherwise the
 * switch says, and on "auto" the night does.
 */
export function isLit(p: Power, pointed: boolean, night: boolean): boolean {
  if (p === "off") return false;
  if (pointed || p === "on") return true;
  return night;
}

/** Throwing the switch: from whatever the sign shows now, to the other. */
export const thrown = (litNow: boolean): Power => (litNow ? "off" : "on");

/** The night, as the page's theme says. */
export const isNight = () =>
  typeof document !== "undefined" &&
  document.documentElement.dataset.theme === "dark";

/** Throws the switch from whatever the bench shows now. */
export function throwSwitch() {
  setPower(thrown(isLit(current, pageHover() >= 0, isNight())));
}
