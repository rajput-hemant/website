import { clockText, lightAt, localHour, type Light } from "./light";

/**
 * The observer's clock and the theme, as one small external store: the
 * caption's "observed at", the sky's glow and the live sun all read it.
 * The snapshot is a short string ("10:42|day"), so it is stable between
 * minutes and cheap to compare; the server has none.
 */
let snapshot: string | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let observer: MutationObserver | null = null;

const isNight = () => document.documentElement.dataset.theme === "dark";

function read(): string {
  return `${clockText(new Date())}|${isNight() ? "night" : "day"}`;
}

function refresh() {
  const next = read();
  if (next === snapshot) return;
  snapshot = next;
  for (const listener of listeners) listener();
}

/**
 * One timeout to the next minute, none while the tab is hidden; coming back
 * reads the clock once and takes up the minute again.
 */
function arm() {
  if (timer) clearTimeout(timer);
  timer = document.hidden
    ? null
    : setTimeout(
        () => {
          refresh();
          arm();
        },
        60_000 - (Date.now() % 60_000)
      );
}

function onVisibility() {
  if (!document.hidden) refresh();
  arm();
}

export function subscribeObserver(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    snapshot = read();
    arm();
    document.addEventListener("visibilitychange", onVisibility);
    observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      if (timer) clearTimeout(timer);
      timer = null;
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
      observer = null;
    }
  };
}

export function observerSnapshot(): string {
  snapshot ??= read();
  return snapshot;
}

export const serverObserver = () => null;

export type Observation = { clock: string; night: boolean; light: Light };

/** Reads a snapshot back: the clock text, day or night, and the light. */
export function observation(snap: string): Observation {
  const [clock = "10:30", when = "day"] = snap.split("|");
  const [hh = "10", mm = "30"] = clock.split(":");
  const night = when === "night";
  const hour = Number(hh) + Number(mm) / 60;
  return { clock, night, light: lightAt(hour, night) };
}

/** The light right now, for the live sky (not a store read). */
export const lightNow = () => lightAt(localHour(new Date()), isNight());
