import {
  guardSurface,
  releaseLost,
  watchPress,
} from "@/flavors/nephele/components/site/press";
import {
  balloonR,
  bearingOf,
  liftOf,
  nearest,
  pathOf,
  PB_C,
  PB_R,
  PB_SIZE,
  polar,
  readyAt,
  sightOf,
  stepFor,
  trackOf,
} from "@/flavors/nephele/lib/pibal";

import { onSceneEvent } from "@/lib/scene/store";

const SVG = "http://www.w3.org/2000/svg";

/** The signed turn from one bearing to another, the short way round. */
const turn = (from: number, to: number) =>
  ((((to - from) % 360) + 540) % 360) - 180;

/**
 * Binds the pilot balloon. The theodolite is laid on a letter's track by
 * the slider (the keyboard's way), by a tap on the board (the track
 * nearest that bearing) or by drawing round the board, where it follows
 * the pointer and settles on the nearest track when let go; the letter
 * it sights is named under the board and its entry in the list is
 * marked. The balloon at the station fills as the letter in the form
 * grows, and when that letter is sent it is let go: it drifts out to its
 * first reading, its track is drawn and the theodolite follows it. Every
 * movement is a CSS transition, so nothing runs between them. A finger
 * moving mostly up or down is left to scroll. Returns the clean-up.
 */
export function bindPibal(root: HTMLElement): () => void {
  const svg = root.querySelector<SVGSVGElement>("[data-pb-svg]");
  const surface = root.querySelector<HTMLElement>("[data-pb-surface]");
  const balloon = root.querySelector<SVGCircleElement>("[data-pb-balloon]");
  const mine = root.querySelector<SVGGElement>("[data-pb-mine]");
  const fill = root.querySelector<HTMLElement>("[data-pb-fill]");
  const gauge = root.querySelector<HTMLElement>("[data-pb-gauge]");
  const status = root.querySelector<HTMLElement>("[data-pb-status]");
  const range = root.querySelector<HTMLInputElement>("[data-pb-range]");
  const tracks = [...root.querySelectorAll<SVGGElement>("[data-pb-track]")];
  const letters = [...root.querySelectorAll<HTMLElement>("[data-pb-letter]")];
  const textarea = document.querySelector<HTMLTextAreaElement>(
    '#start textarea[name="body"]'
  );
  if (!svg || !surface || !balloon) return () => {};
  const min = Number(root.dataset.min) || 1;
  const max = Number(root.dataset.max) || 1;
  const step = Number(root.dataset.step) || stepFor(1);
  const sights = (root.dataset.sights ?? "")
    .split(",")
    .filter(Boolean)
    .map(Number);

  // The theodolite's bearing, never wrapped, so it always turns the short way.
  let az = sights[0] ?? 0;
  const lay = (bearing: number) => {
    az += turn(az, bearing);
    root.style.setProperty("--az", `${az.toFixed(1)}deg`);
  };

  const feedRows = (id: string) =>
    document.querySelectorAll<HTMLElement>(`[data-scene-item="request:${id}"]`);
  let sighted = 0;
  const sight = (i: number) => {
    if (i < 0 || i >= sights.length) return;
    sighted = i;
    lay(sights[i] ?? 0);
    tracks.forEach((t, k) => t.toggleAttribute("data-current", k === i));
    letters.forEach((li, k) => {
      li.hidden = k !== i;
      const id = li.dataset.thread ?? "";
      for (const row of feedRows(id))
        row.toggleAttribute("data-current", k === i);
    });
    if (range) {
      range.value = String(i);
      const li = letters[i];
      const name = li?.querySelector("a")?.textContent ?? "";
      const rest = li?.querySelector("span")?.textContent ?? "";
      range.setAttribute("aria-valuetext", `${name}, ${rest}`);
    }
  };

  // The balloon at the station, filled by the letter in the form.
  let chars = 0;
  const inflate = () => {
    chars = textarea ? textarea.value.trim().length : 0;
    const lift = liftOf(chars, max);
    // As a style, so the balloon swells by its transition rather than jumping.
    balloon.style.setProperty("r", `${balloonR(lift)}px`);
    fill?.style.setProperty("--lift", lift.toFixed(3));
    root.toggleAttribute("data-ready", readyAt(chars, min));
    if (!gauge) return;
    gauge.textContent =
      chars === 0
        ? `The balloon is empty. Write a letter to fill it; it may go at ${min} characters.`
        : readyAt(chars, min)
          ? `Filled to ${chars} of ${max} characters. It goes up when the letter is sent.`
          : `Filling: ${chars} characters. It may go at ${min}.`;
  };

  // Sent from this form: let the balloon go, as filled when it was sent.
  let armed = 0;
  let released = 0;
  let refill = 0;
  const form = textarea?.form ?? null;
  const submit = () => {
    armed = chars;
  };
  const release = () => {
    if (!armed || !mine) return;
    const filled = armed;
    armed = 0;
    released++;
    const ascent = trackOf(`sent-${released}-${filled}`, 1, step);
    const at = ascent.points[0];
    if (!at) return;
    // Its first reading stays plotted, with its track from the station.
    const line = document.createElementNS(SVG, "path");
    line.setAttribute("d", pathOf(ascent.points));
    line.setAttribute("class", "nf-pb-line nf-pb-sent-line");
    const reading = document.createElementNS(SVG, "circle");
    reading.setAttribute("cx", String(at.x));
    reading.setAttribute("cy", String(at.y));
    reading.setAttribute("r", "2.6");
    reading.setAttribute("class", "nf-pb-reading");
    const right = at.x >= PB_C;
    const name = document.createElementNS(SVG, "text");
    name.setAttribute("x", String(at.x + (right ? 7 : -7)));
    name.setAttribute("y", String(at.y + 4));
    name.setAttribute("text-anchor", right ? "start" : "end");
    name.setAttribute("class", "nf-pb-no");
    name.textContent = "Yours";
    // The balloon itself climbs on along its bearing until it is out of
    // sight at the board's edge, smaller the higher it goes.
    const flown = document.createElementNS(SVG, "circle");
    flown.setAttribute("cx", String(PB_C));
    flown.setAttribute("cy", String(PB_C));
    flown.setAttribute("r", String(balloonR(liftOf(filled, max))));
    flown.setAttribute("class", "nf-pb-balloon nf-pb-flown");
    const g = document.createElementNS(SVG, "g");
    g.setAttribute("class", "nf-pb-track nf-pb-sent");
    g.setAttribute("data-current", "");
    g.append(line, reading, name, flown);
    mine.append(g);
    // Reading a box flushes the balloon at the station, so its flight transitions from there.
    void g.getBoundingClientRect();
    g.setAttribute("data-away", "");
    const far = polar(sightOf(ascent), PB_R - 8);
    flown.style.transform = `translate(${(far.x - PB_C).toFixed(1)}px, ${(far.y - PB_C).toFixed(1)}px) scale(0.3)`;
    lay(sightOf(ascent));
    tracks.forEach((t) => t.removeAttribute("data-current"));
    for (const old of mine.querySelectorAll("[data-current]"))
      if (old !== g) old.removeAttribute("data-current");
    // The form empties itself after this event; read it once it has.
    window.clearTimeout(refill);
    refill = window.setTimeout(inflate, 60);
    if (status) {
      status.hidden = false;
      status.textContent =
        released === 1
          ? "Your balloon is away: its first reading is plotted on the board, and the letter shows here once it is approved."
          : `${released} balloons away from this visit, each plotted on the board.`;
    }
  };

  /** The bearing of a pointer from the station. */
  const bearingAt = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    const k = PB_SIZE / Math.max(1, r.width);
    return bearingOf((e.clientX - r.left) * k, (e.clientY - r.top) * k);
  };

  let press: {
    id: number;
    x: number;
    y: number;
    on: boolean;
    touch: boolean;
  } | null = null;
  let unwatch = () => {};

  // A draw settles on the nearest track; a press let go on the board
  // without moving lays on the nearest to where it landed; one let go
  // off the board changes nothing.
  const finish = (up: PointerEvent | null) => {
    if (!press) return;
    const { id, on } = press;
    press = null;
    unwatch();
    unwatch = () => {};
    root.removeAttribute("data-sighting");
    if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
    if (on) {
      sight(nearest(sights, ((az % 360) + 360) % 360));
      return;
    }
    if (!up) return;
    const at = up.target;
    if (at instanceof Node && surface.contains(at))
      sight(nearest(sights, bearingAt(up)));
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || sights.length === 0) return;
    finish(null);
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      on: false,
      touch: e.pointerType === "touch",
    };
    unwatch = watchPress(
      e.pointerId,
      (up) => finish(up),
      () => finish(null)
    );
  };
  const move = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    if (!press.touch && releaseLost(e)) {
      finish(null);
      return;
    }
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.on) {
      if (Math.hypot(dx, dy) < (press.touch ? 10 : 4)) return;
      if (press.touch && Math.abs(dy) > Math.abs(dx)) {
        finish(null);
        return;
      }
      press.on = true;
      root.setAttribute("data-sighting", "");
      surface.setPointerCapture(e.pointerId);
    }
    lay(bearingAt(e));
  };
  const input = () => sight(Number(range?.value ?? 0));

  const unguard = guardSurface(surface);
  surface.addEventListener("pointerdown", down);
  surface.addEventListener("pointermove", move);
  range?.addEventListener("input", input);
  textarea?.addEventListener("input", inflate);
  form?.addEventListener("submit", submit);
  const offSent = onSceneEvent((event) => {
    if (event.type === "ask:sent") release();
  });
  inflate();
  if (sights.length) sight(sighted);
  return () => {
    window.clearTimeout(refill);
    surface.removeEventListener("pointerdown", down);
    surface.removeEventListener("pointermove", move);
    finish(null);
    unguard();
    range?.removeEventListener("input", input);
    textarea?.removeEventListener("input", inflate);
    form?.removeEventListener("submit", submit);
    offSent();
    for (const li of letters)
      for (const row of feedRows(li.dataset.thread ?? ""))
        row.removeAttribute("data-current");
  };
}
