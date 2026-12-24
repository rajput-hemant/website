"use client";

import * as React from "react";

/**
 * The vasculum's bolt, on the tin's rim: the control that opens it. Press
 * it (a click, a tap, Enter or Space) and the bolt slides free and the door
 * drops open; press again to shut it. With a mouse, pen or finger the bolt
 * can also be slid along its slot: let go past halfway and it opens (or
 * shuts), short of that it slips back. Only a sideways slide moves it, so a
 * vertical swipe over it still scrolls the page. Everything that moves is a
 * CSS transition or a direct write on a pointer move: no frame loop, so at
 * rest it costs nothing. Escape inside the tin shuts it.
 */
export function VasculumBolt({
  contentsId,
  children,
}: {
  contentsId: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const boltRef = React.useRef<HTMLButtonElement>(null);
  const openNow = React.useEffectEvent(() => open);
  const commit = React.useEffectEvent((next: boolean) => setOpen(next));

  React.useEffect(() => {
    const bolt = boltRef.current;
    const root = rootRef.current;
    if (!bolt || !root) return;
    let id = -1;
    let startX = 0;
    let from = 0;
    let at = 0;
    let travel = 0;
    let moved = false;
    /** Set when a mouse or pen slid the bolt: the click that follows is not a second press. */
    let swallow = false;

    const write = (x: number | null) => {
      if (x === null) root.style.removeProperty("--slide");
      else root.style.setProperty("--slide", `${x}px`);
      root.toggleAttribute("data-sliding", x !== null);
    };
    const end = (keep: boolean) => {
      if (id === -1) return;
      id = -1;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      write(null);
      if (keep && moved) commit(at > travel / 2);
    };
    function up(event: PointerEvent) {
      if (event.pointerId === id) end(true);
    }
    function cancel(event: PointerEvent) {
      // The browser took the gesture (a vertical swipe scrolls): put it back.
      if (event.pointerId === id) end(false);
    }
    function move(event: PointerEvent) {
      if (event.pointerId !== id) return;
      // No button held: the release was lost, so this press is over.
      if (event.buttons === 0) {
        end(false);
        return;
      }
      const dx = event.clientX - startX;
      if (!moved && Math.abs(dx) < 4) return;
      if (!moved) {
        moved = true;
        // A touch that moved sends no click: only a mouse or pen arms this.
        swallow = event.pointerType !== "touch";
      }
      at = Math.min(travel, Math.max(0, from + dx));
      write(at);
    }
    const down = (event: PointerEvent) => {
      swallow = false;
      if (id !== -1 || !event.isPrimary || event.button > 0) return;
      const slot = bolt.parentElement;
      travel = Math.max(0, (slot?.clientWidth ?? 0) - bolt.offsetWidth);
      id = event.pointerId;
      startX = event.clientX;
      from = openNow() ? travel : 0;
      at = from;
      moved = false;
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
    };
    const click = (event: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const noDrag = (event: DragEvent) => event.preventDefault();

    bolt.addEventListener("pointerdown", down);
    bolt.addEventListener("click", click, true);
    bolt.addEventListener("dragstart", noDrag);
    return () => {
      bolt.removeEventListener("pointerdown", down);
      bolt.removeEventListener("click", click, true);
      bolt.removeEventListener("dragstart", noDrag);
      end(false);
    };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape" || !open) return;
    setOpen(false);
    boltRef.current?.focus();
  };

  return (
    <div
      ref={rootRef}
      className="vasculum"
      data-open={open ? "" : undefined}
      onKeyDown={onKeyDown}
    >
      <div className="vasculum__rim">
        <span className="vasculum__slot">
          <button
            ref={boltRef}
            type="button"
            aria-expanded={open}
            aria-controls={contentsId}
            data-voice="clasp"
            onClick={() => setOpen((was) => !was)}
            className="vasculum__bolt"
          >
            {open ? "Shut" : "Open"}
            <span className="sr-only"> the vasculum</span>
          </button>
        </span>
      </div>
      {children}
    </div>
  );
}
