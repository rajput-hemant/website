"use client";

import * as React from "react";
import {
  DRAG_SLOP,
  posByDrag,
  stationAtX,
  stationByKey,
  stationNear,
} from "@/flavors/broadside/lib/letter-run";

import { useOwner } from "@/components/semantic/ask/owner-provider";
import { usePendingThreads } from "@/components/semantic/ask/pending-messages";

/** The most of the draft the slip carries; the rest is the slip's to imagine. */
const SLIP_CHARS = 120;

/**
 * The hand on the letter run's bed. The radios already move the slip (CSS
 * reads the checked one); this adds a drag and a tap on the bed and Home
 * and End on the group, and lets the slip carry the words being written
 * above. A press on the bed carries the slip only once it has moved
 * `DRAG_SLOP` pixels sideways (a finger moving mostly up or down is left to
 * scroll the page); while it moves its position is one custom property,
 * `--at`, and on release it settles on the nearest station by checking that
 * radio. A press that never travelled is a tap: the station under it. A
 * release anywhere, a cancel or a move with no button held ends it; there
 * is no click to swallow, since the bed itself takes none. Nothing runs at
 * rest.
 */
export function LetterRunHand({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { owner } = useOwner();

  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (owner) root.setAttribute("data-owner", "");
    else root.removeAttribute("data-owner");
  }, [owner]);

  React.useEffect(() => {
    const root = ref.current;
    const bed = root?.querySelector<HTMLElement>("[data-run-bed]");
    const slip = root?.querySelector<HTMLElement>("[data-run-slip]");
    if (!root || !bed || !slip) return;
    const radios = [
      ...root.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
    ];
    const words = [...root.querySelectorAll<HTMLElement>("[data-run-words]")];
    const prompt = words[0]?.textContent ?? "";

    const checked = () => {
      const i = radios.findIndex((radio) => radio.checked);
      return i < 0 ? 0 : i;
    };
    const choose = (i: number, focus: boolean) => {
      const radio = radios[i];
      if (!radio) return;
      radio.checked = true;
      if (focus) radio.focus();
    };

    let press: {
      id: number;
      x: number;
      y: number;
      from: number;
      travel: number;
      at: number;
      moving: boolean;
    } | null = null;

    const release = (settle: boolean) => {
      if (!press) return;
      const { moving, at } = press;
      press = null;
      root.removeAttribute("data-carrying");
      root.style.removeProperty("--at");
      if (settle && moving) choose(stationNear(at), false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
    function move(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // No button held: the release happened where no event reached us.
      if (e.buttons === 0) {
        release(true);
        return;
      }
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      if (!press.moving) {
        if (Math.abs(dx) < DRAG_SLOP) {
          // A finger that sets off up or down is scrolling; let it.
          if (Math.abs(dy) >= DRAG_SLOP) release(false);
          return;
        }
        if (Math.abs(dy) > Math.abs(dx)) {
          release(false);
          return;
        }
        press.moving = true;
        root?.setAttribute("data-carrying", "");
      }
      press.at = posByDrag(press.from, dx, press.travel);
      root?.style.setProperty("--at", press.at.toFixed(4));
    }
    function up(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      if (!press.moving && bed) {
        const box = bed.getBoundingClientRect();
        choose(stationAtX(e.clientX - box.left, box.width), false);
      }
      release(true);
    }
    function cancel(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // The browser took the gesture (a scroll): the slip goes back.
      release(false);
    }
    const down = (e: PointerEvent) => {
      if (press || e.button !== 0) return;
      const pad = slip.offsetLeft;
      press = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        from: checked(),
        travel: bed.clientWidth - slip.offsetWidth - 2 * pad,
        at: checked(),
        moving: false,
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
    };
    const key = (e: KeyboardEvent) => {
      const next = stationByKey(e.key);
      if (next === null) return;
      if (!(e.target instanceof HTMLInputElement)) return;
      e.preventDefault();
      choose(next, true);
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    // The slip carries the words being written in the slip above.
    const write = (e: Event) => {
      const field = e.target;
      if (!(field instanceof HTMLTextAreaElement)) return;
      if (!field.closest("#start")) return;
      const text = field.value.trim().replace(/\s+/g, " ");
      const shown =
        text.length === 0
          ? prompt
          : text.length > SLIP_CHARS
            ? `${text.slice(0, SLIP_CHARS - 1).trimEnd()}…`
            : text;
      for (const word of words) word.textContent = shown;
    };

    bed.addEventListener("pointerdown", down);
    bed.addEventListener("dragstart", noDrag);
    root.addEventListener("keydown", key);
    document.addEventListener("input", write);
    root.setAttribute("data-bound", "");
    return () => {
      release(false);
      bed.removeEventListener("pointerdown", down);
      bed.removeEventListener("dragstart", noDrag);
      root.removeEventListener("keydown", key);
      document.removeEventListener("input", write);
      root.removeAttribute("data-bound");
    };
  }, []);

  return (
    <div ref={ref} className="lr-body">
      {children}
    </div>
  );
}

/** The reader's step for the author: their own notes skip it. */
export function RunAuthorLine() {
  const { owner } = useOwner();
  return owner ? (
    <p>Signed in as the author: your notes skip this and go up at once.</p>
  ) : (
    <p>
      Nothing is public until it is approved; meanwhile yours stays in view in
      this browser.
    </p>
  );
}

/** How many of this browser's own letters are waiting to be read. */
export function RunPendingLine({
  publishedSlugs,
}: {
  publishedSlugs: readonly string[];
}) {
  const waiting = usePendingThreads(publishedSlugs).length;
  if (waiting === 0) return null;
  return (
    <p>
      {waiting === 1
        ? "One of yours, sent from this browser, is waiting to be read."
        : `${waiting} of yours, sent from this browser, are waiting to be read.`}
    </p>
  );
}
