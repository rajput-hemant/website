"use client";

import * as React from "react";

/**
 * A loupe on the contact sheet: a lens that magnifies the frames under it,
 * resting on the first frame and following a mouse across the sheet, or
 * moving to the frame that takes keyboard focus. The magnified view is a
 * second, inert copy of the sheet, scaled about the lens and clipped to it,
 * so nothing is measured or drawn per frame: a move writes two custom
 * properties. Touch leaves the lens where it rests.
 */
export function ContactLoupe({
  children,
  copy,
}: {
  children: React.ReactNode;
  /** The same sheet again, for the lens: aria-hidden and inert. */
  copy: React.ReactNode;
}) {
  // The lens copy arrives once the fonts are in: a copy laid out before
  // them would reflow, magnified, as the type swaps.
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    void document.fonts.ready.then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  const place = (el: HTMLElement, x: number, y: number) => {
    for (const [name, value] of [
      ["--lx", x],
      ["--ly", y],
      ["--ring-x", x],
      ["--ring-y", y],
    ]) {
      el.style.setProperty(String(name), `${Math.round(Number(value))}px`);
    }
  };
  return (
    <div
      className="fd-loupe-table"
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const r = event.currentTarget.getBoundingClientRect();
        place(
          event.currentTarget,
          event.clientX - r.left,
          event.clientY - r.top
        );
      }}
      onFocus={(event) => {
        const frame =
          event.target instanceof Element
            ? event.target.closest("[data-contact-frame]")
            : null;
        if (!frame) return;
        const r = event.currentTarget.getBoundingClientRect();
        const f = frame.getBoundingClientRect();
        place(
          event.currentTarget,
          f.left + f.width / 2 - r.left,
          f.top + f.height * 0.35 - r.top
        );
      }}
    >
      {children}
      <div aria-hidden inert className="fd-loupe-lens">
        {ready ? <div className="fd-loupe-copy">{copy}</div> : null}
      </div>
      <div aria-hidden className="fd-loupe-track">
        <div className="fd-loupe-ring" />
      </div>
    </div>
  );
}
