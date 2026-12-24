"use client";

import * as React from "react";
import {
  DRAG_SLOP,
  envelopesFor,
  holeByKey,
  sayCount,
  tagCount,
} from "@/flavors/runout/lib/rack";
import { cssVars } from "@/flavors/runout/lib/utils";

import { excerpt } from "@/lib/ask/format";
import { useOwner } from "@/components/semantic/ask/owner-provider";
import { usePendingThreads } from "@/components/semantic/ask/pending-messages";

/** How many of the reader's own waiting letters the note names. */
const UNREAD_LISTED = 3;

/**
 * The hand on the pigeonholes. The radios already open a hole (CSS reads
 * the checked one, and a click or tap on a hole is its label's); this adds
 * Home and End on the group and a sweep: a press that travels `DRAG_SLOP`
 * pixels sideways opens each hole it passes over, while a finger that sets
 * off up or down is left to scroll the page. A release anywhere, a cancel
 * or a move with no button held ends the sweep; nothing is armed to
 * swallow a click, since the click that ends a mouse sweep lands on the
 * hole it already opened (or on none). Nothing runs at rest.
 */
export function PigeonholesHand({ children }: { children: React.ReactNode }) {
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
    const cabinet = root?.querySelector<HTMLElement>("[data-rack-cabinet]");
    if (!root || !cabinet) return;
    const radios = [
      ...cabinet.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
    ];
    const open = (i: number, focus: boolean) => {
      const radio = radios[i];
      if (!radio) return;
      radio.checked = true;
      if (focus) radio.focus();
    };
    /** The hole under a point, by what is drawn there (the rack wraps on a phone). */
    const holeAt = (x: number, y: number): number => {
      const hit = document.elementFromPoint(x, y);
      const hole = hit instanceof Element ? hit.closest(".rack-hole") : null;
      if (!hole || !cabinet.contains(hole)) return -1;
      const radio = hole.querySelector('input[type="radio"]');
      return radio instanceof HTMLInputElement ? radios.indexOf(radio) : -1;
    };

    let press: { id: number; x: number; y: number; sweeping: boolean } | null =
      null;
    const end = () => {
      if (!press) return;
      press = null;
      root.removeAttribute("data-sweeping");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    function up(e: PointerEvent) {
      if (press && e.pointerId === press.id) end();
    }
    function move(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // No button held: the release happened where no event reached us.
      if (e.buttons === 0) {
        end();
        return;
      }
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      if (!press.sweeping) {
        if (Math.abs(dx) < DRAG_SLOP) {
          // Set off up or down: a scroll, not a sweep.
          if (Math.abs(dy) >= DRAG_SLOP) end();
          return;
        }
        if (Math.abs(dy) > Math.abs(dx)) {
          end();
          return;
        }
        press.sweeping = true;
        root?.setAttribute("data-sweeping", "");
      }
      const i = holeAt(e.clientX, e.clientY);
      if (i >= 0 && !radios[i]?.checked) open(i, false);
    }
    const down = (e: PointerEvent) => {
      if (press || e.button !== 0) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, sweeping: false };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    const key = (e: KeyboardEvent) => {
      const next = holeByKey(e.key);
      if (next === null || !(e.target instanceof HTMLInputElement)) return;
      e.preventDefault();
      open(next, true);
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    cabinet.addEventListener("pointerdown", down);
    cabinet.addEventListener("keydown", key);
    cabinet.addEventListener("dragstart", noDrag);
    root.setAttribute("data-bound", "");
    return () => {
      end();
      cabinet.removeEventListener("pointerdown", down);
      cabinet.removeEventListener("keydown", key);
      cabinet.removeEventListener("dragstart", noDrag);
      root.removeAttribute("data-bound");
    };
  }, []);

  return (
    <div ref={ref} className="rack-body">
      {children}
    </div>
  );
}

/** The reader's own letters still waiting, as this browser keeps them. */
function useUnread(publishedSlugs: readonly string[]) {
  return usePendingThreads(publishedSlugs);
}

/** The "To be read" tag's count, in figures or in words. */
export function UnreadCount({
  publishedSlugs,
  words = false,
}: {
  publishedSlugs: readonly string[];
  words?: boolean;
}) {
  const n = useUnread(publishedSlugs).length;
  return words
    ? n === 0
      ? "(empty)"
      : `(${sayCount(n)} of yours)`
    : tagCount(n);
}

/** The reader's own waiting letters as envelopes in the hole. */
export function UnreadEnvelopes({
  publishedSlugs,
}: {
  publishedSlugs: readonly string[];
}) {
  const drawn = envelopesFor(useUnread(publishedSlugs).length);
  if (drawn === 0) return <span className="rack-empty mono">Empty</span>;
  return Array.from({ length: drawn }, (_, i) => (
    <span
      key={i}
      className="rack-env"
      data-yours=""
      style={cssVars({ "--i": String(i), "--n": String(drawn) })}
    />
  ));
}

/** The "To be read" note: the author skips the hole; a reader sees their own waiting letters. */
export function UnreadNote({
  publishedSlugs,
}: {
  publishedSlugs: readonly string[];
}) {
  const { owner } = useOwner();
  const unread = useUnread(publishedSlugs);
  if (owner) {
    return (
      <p>
        Signed in as the owner: your letters skip this hole and go up at once.
      </p>
    );
  }
  if (unread.length === 0) {
    return (
      <p>
        Nothing of yours is waiting. A letter sent from this browser waits here,
        in view to you alone, until it is approved.
      </p>
    );
  }
  const more = unread.length - UNREAD_LISTED;
  return (
    <>
      <ul className="rack-list">
        {unread.slice(0, UNREAD_LISTED).map((letter) => (
          <li
            key={`${letter.slug}-${letter.createdAt}`}
            className="rack-letter"
          >
            <span className="mono text-ink">Yours</span>
            <span className="rack-opening">{excerpt(letter.body, 56)}</span>
          </li>
        ))}
      </ul>
      {more > 0 ? (
        <p className="mono">
          And {more} more of yours, waiting in the mailbag below.
        </p>
      ) : null}
    </>
  );
}
