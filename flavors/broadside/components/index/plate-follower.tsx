"use client";

import * as React from "react";
import { carryPoster } from "@/flavors/broadside/components/run/carry";
import {
  besideLine,
  createFollow,
  landFollow,
  plateTarget,
  stepFollow,
  type Band,
  type Box,
  type Ink,
} from "@/flavors/broadside/lib/follow";
import { drift } from "@/flavors/broadside/lib/scene/drift";

import { usePublicPathname } from "@/lib/public-pathname";
import { clearHovered, setHovered } from "@/lib/scene/store";

/** The gap between the pointer and the plate's near edge, px. */
const GAP = 28;
/** The media the dock exists in (styles.css, `.type-dock`). */
const DESK = "(width >= 64rem) and (hover: hover) and (pointer: fine)";

const plateOf = (target: EventTarget | null) => {
  if (!(target instanceof Element)) return null;
  const link = target.closest<HTMLElement>("[data-project-link]");
  const slug = link?.closest<HTMLElement>("[data-project]")?.dataset.slug;
  return link && slug ? { link, id: `plate:${slug}` } : null;
};

/** The ink of every name on the sheet, line by line: what the plate keeps off. */
const inkOf = (list: HTMLElement, out: Ink[]) => {
  out.length = 0;
  const range = document.createRange();
  for (const name of list.querySelectorAll("[data-project-name]")) {
    range.selectNodeContents(name);
    for (const r of range.getClientRects())
      out.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
  }
  return out;
};

/** The name's own box: the ink the plate must stay clear of. */
const nameBox = (link: HTMLElement) =>
  (
    link.querySelector<HTMLElement>("[data-project-name]") ?? link
  ).getBoundingClientRect();

/**
 * The index's travelling plate. Pointing at a line prints that project on
 * the 3D sheet (the shared scene store's `hovered`), and the sheet leaves
 * its dock to travel with the pointer, held above (or below) the line so
 * it never covers the name being read, and across from the other names so
 * it covers none of them either, its speed bending the paper
 * (`drift`). Keyboard focus brings it level with the focused line, in its
 * own column, so it covers no name. It never rises above the top of the
 * lines, so the case and the page's head stay clear. It only travels while the 3D sheet is
 * live, motion is on and the desk layout shows the dock; otherwise it
 * stays docked and still swaps plates, and if the scene steps down while
 * it is away it goes home at once. Opening a line carries its plate into
 * the sheet (`carryPoster`), as the cover's fan does. Frames run only while it travels; the
 * transform is written directly.
 */
export function PlateFollower() {
  const pathname = usePublicPathname();

  React.useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-plate-follower]");
    const list = document.querySelector<HTMLElement>("[data-project-list]");
    if (!el || !list) return;
    const desk = window.matchMedia(DESK);
    const f = createFollow();
    const target = { x: 0, y: 0 };
    const dock: Box = { left: 0, top: 0, width: 0, height: 0 };
    const viewport = { width: 0, height: 0 };
    const band: Band = { top: 0, bottom: 0 };
    const ink: Ink[] = [];
    const none: Ink[] = [];
    let banded = false;
    let mode: "dock" | "pointer" | "focus" = "dock";
    let focused: HTMLElement | null = null;
    let px = 0;
    let py = 0;
    let frame = 0;
    let last = 0;

    const live = () => el.querySelector("[data-scene-live]") !== null;
    const travels = () =>
      desk.matches &&
      live() &&
      document.documentElement.dataset.motion === "on";

    // Only the live scene can wake the shared clock; without it there is nothing to redraw.
    const wake = () => drift.wake?.();

    const apply = () => {
      el.style.transform =
        f.x === 0 && f.y === 0
          ? ""
          : `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px, 0)`;
      drift.vx = f.vx;
      drift.vy = f.vy;
      wake();
    };

    const loop = (now: number) => {
      const dt = last ? (now - last) / 1000 : 1 / 60;
      last = now;
      const moving = stepFollow(f, Math.min(dt, 1 / 20));
      apply();
      frame = moving ? requestAnimationFrame(loop) : 0;
      if (!moving) last = 0;
    };

    const retarget = () => {
      if (!travels() || mode === "dock") {
        f.tx = 0;
        f.ty = 0;
      } else {
        const r = el.getBoundingClientRect();
        // The box as docked: the rect carries the current offset.
        dock.left = r.left - f.x;
        dock.top = r.top - f.y;
        dock.width = r.width;
        dock.height = r.height;
        viewport.width = document.documentElement.clientWidth;
        viewport.height = window.innerHeight;
        if (mode === "focus" && focused) {
          // Keyboard focus: the plate stays in its own column, level with
          // the focused line, so it covers no name, its own or the next.
          const box = nameBox(focused);
          f.tx = 0;
          f.ty = besideLine(box, dock, viewport.height);
        } else {
          // The sheet's lines begin under the case: the plate never rises
          // over the case or the page's head above them.
          plateTarget(
            px,
            py,
            dock,
            viewport,
            GAP,
            target,
            banded ? band : null,
            list.getBoundingClientRect().top,
            banded ? inkOf(list, ink) : none
          );
          f.tx = target.x;
          f.ty = target.y;
        }
      }
      if (!travels()) {
        cancelAnimationFrame(frame);
        frame = 0;
        landFollow(f);
        apply();
        return;
      }
      frame ||= requestAnimationFrame(loop);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
      mode = "pointer";
      const hit = plateOf(e.target);
      banded = hit !== null;
      if (hit) {
        const box = nameBox(hit.link);
        band.top = box.top;
        band.bottom = box.bottom;
      }
      retarget();
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mode = focused ? "focus" : "dock";
      retarget();
    };
    const over = (e: PointerEvent) => {
      const hit = plateOf(e.target);
      if (hit) setHovered(hit.id);
    };
    const out = (e: PointerEvent) => {
      const hit = plateOf(e.target);
      if (!hit) return;
      if (e.relatedTarget instanceof Node && hit.link.contains(e.relatedTarget))
        return;
      clearHovered(hit.id);
    };
    const focusIn = (e: FocusEvent) => {
      const hit = plateOf(e.target);
      if (!hit) return;
      setHovered(hit.id);
      focused = hit.link;
      if (mode !== "pointer") mode = "focus";
      retarget();
    };
    const focusOut = (e: FocusEvent) => {
      const hit = plateOf(e.target);
      if (!hit) return;
      clearHovered(hit.id);
      focused = null;
      if (mode === "focus") mode = "dock";
      retarget();
    };
    const reflow = () => {
      if (mode !== "dock") retarget();
    };
    // Opening a line carries its plate into the sheet: from beside the line
    // where its own plate shows (a phone, or before the scene is in), else
    // from the travelling plate, wherever it stands.
    const open = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const hit = plateOf(e.target);
      if (!hit) return;
      const own = hit.link
        .closest("[data-project]")
        ?.querySelector<HTMLElement>(".line-plate");
      // The line's plate as printed: its poster's frame fills the box it is laid in.
      const poster = own?.firstElementChild ?? null;
      const ownBox = own?.getBoundingClientRect();
      const box =
        ownBox && ownBox.width > 0
          ? ownBox
          : desk.matches
            ? el.getBoundingClientRect()
            : null;
      carryPoster(poster, box ?? null);
    };

    // The scene stepping down mid-travel (or the canvas leaving): the
    // plate goes home at once, so the poster never shows over the list.
    const stepped = new MutationObserver(() => {
      if (!live() && (f.x !== 0 || f.y !== 0 || frame !== 0)) retarget();
    });
    stepped.observe(el, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-scene-live"],
    });

    list.addEventListener("pointermove", move);
    list.addEventListener("pointerleave", leave);
    list.addEventListener("pointerover", over);
    list.addEventListener("pointerout", out);
    list.addEventListener("focusin", focusIn);
    list.addEventListener("focusout", focusOut);
    list.addEventListener("click", open, true);
    addEventListener("scroll", reflow, { passive: true });
    addEventListener("resize", reflow);
    desk.addEventListener("change", retarget);
    return () => {
      cancelAnimationFrame(frame);
      stepped.disconnect();
      list.removeEventListener("pointermove", move);
      list.removeEventListener("pointerleave", leave);
      list.removeEventListener("pointerover", over);
      list.removeEventListener("pointerout", out);
      list.removeEventListener("focusin", focusIn);
      list.removeEventListener("focusout", focusOut);
      list.removeEventListener("click", open, true);
      removeEventListener("scroll", reflow);
      removeEventListener("resize", reflow);
      desk.removeEventListener("change", retarget);
      drift.vx = 0;
      drift.vy = 0;
      el.style.transform = "";
      setHovered(null);
    };
  }, [pathname]);

  return null;
}
