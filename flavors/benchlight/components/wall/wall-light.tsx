"use client";

import * as React from "react";

import { usePublicPathname } from "@/lib/public-pathname";

const WALL = "[data-bn-wall]";
const ITEM = "[data-project]";

/**
 * The light on the wall, after idle: the only light in the room is the
 * one in your hand. A mouse or pen carries a torch (a warm pool that
 * follows the pointer, written straight to its transform, one write a
 * frame at most and none while still); keyboard focus carries it to the
 * focused sign. Every sign stands off the brick, so its shadow swings
 * away from the torch as it moves. A finger has no hover, so on a touch
 * screen the first sign strikes on arrival and then the sign that scrolls
 * through the middle of the screen is the one lit (`data-lit`).
 * The sign under the light strikes by the stylesheet's rules; nothing
 * here runs while nothing moves.
 */
export function WallLight() {
  const pathname = usePublicPathname();
  React.useEffect(() => {
    const wall = document.querySelector<HTMLElement>(WALL);
    const torch = wall?.querySelector<HTMLElement>("[data-bn-torch]");
    if (!wall || !torch) return;
    const ac = new AbortController();
    const { signal } = ac;
    let frame = 0;
    let x = 0;
    let y = 0;
    // The signs stand off the brick: each one's shadow falls away from the
    // torch, further the further it is. Their centres, in the wall's own
    // pixels, are measured when the light comes on and on resize.
    const hangs = [...wall.querySelectorAll<HTMLElement>(".bn-hung")];
    const centres = new Float32Array(hangs.length * 2);
    let measured = false;
    const measure = () => {
      const w = wall.getBoundingClientRect();
      hangs.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        centres[i * 2] = r.left - w.left + r.width / 2;
        centres[i * 2 + 1] = r.top - w.top + r.height / 2;
      });
      measured = true;
    };
    const draw = () => {
      frame = 0;
      torch.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!measured) measure();
      for (let i = 0; i < hangs.length; i++) {
        const el = hangs[i];
        if (!el) continue;
        const dx = (centres[i * 2] ?? 0) - x;
        const dy = (centres[i * 2 + 1] ?? 0) - y;
        const d = Math.hypot(dx, dy) || 1;
        // A standoff of a few centimetres: the shadow's throw grows with
        // the angle of the light, and stops short of absurd.
        const reach = Math.min(22, 4 + d * 0.025);
        el.style.setProperty("--bn-sx", `${((dx / d) * reach).toFixed(1)}px`);
        el.style.setProperty("--bn-sy", `${((dy / d) * reach).toFixed(1)}px`);
      }
    };
    const rest = () => {
      for (const el of hangs) {
        el.style.removeProperty("--bn-sx");
        el.style.removeProperty("--bn-sy");
      }
    };
    window.addEventListener(
      "resize",
      () => {
        measured = false;
      },
      {
        signal,
        passive: true,
      }
    );
    // Where the torch was last aimed, in the window: the page scrolling
    // under a still pointer moves the wall, so the pool is aimed again
    // from there (one write a frame at most, none at rest).
    let cx0 = 0;
    let cy0 = 0;
    // The torch is in a hand (a mouse or pen), not carried to a focus: a
    // focused sign scrolls with the page, and so does its light.
    let hand = false;
    const aim = (cx: number, cy: number) => {
      cx0 = cx;
      cy0 = cy;
      const r = wall.getBoundingClientRect();
      x = Math.round(cx - r.left);
      y = Math.round(cy - r.top);
      wall.dataset.torch = "";
      if (!frame) frame = requestAnimationFrame(draw);
    };
    wall.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        hand = true;
        aim(e.clientX, e.clientY);
      },
      { signal, passive: true }
    );
    window.addEventListener(
      "scroll",
      () => {
        if ("torch" in wall.dataset && hand) aim(cx0, cy0);
      },
      { signal, passive: true }
    );
    wall.addEventListener(
      "pointerleave",
      () => {
        delete wall.dataset.torch;
        rest();
      },
      { signal }
    );
    wall.addEventListener(
      "focusin",
      (e) => {
        const item =
          e.target instanceof Element ? e.target.closest(ITEM) : null;
        if (!item) return;
        const r = item.getBoundingClientRect();
        hand = false;
        aim(r.left + r.width / 2, r.top + r.height * 0.35);
      },
      { signal }
    );
    wall.addEventListener(
      "focusout",
      (e) => {
        if (!(
          e.relatedTarget instanceof Node && wall.contains(e.relatedTarget)
        )) {
          delete wall.dataset.torch;
          rest();
        }
      },
      { signal }
    );

    // A touch screen: the sign crossing the middle of the screen is lit.
    let observer: IntersectionObserver | undefined;
    if (window.matchMedia("(hover: none)").matches) {
      // On arrival the first sign strikes, so the wall is never all dark
      // at the top; the middle band takes the light on from there.
      let lit: Element | null = wall.querySelector(ITEM);
      lit?.setAttribute("data-lit", "");
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting || entry.target === lit) continue;
            lit?.removeAttribute("data-lit");
            lit = entry.target;
            lit.setAttribute("data-lit", "");
          }
        },
        { rootMargin: "-42% 0px -42% 0px" }
      );
      for (const item of wall.querySelectorAll(ITEM)) observer.observe(item);
    }

    return () => {
      ac.abort();
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      delete wall.dataset.torch;
      rest();
      for (const item of wall.querySelectorAll("[data-lit]"))
        item.removeAttribute("data-lit");
    };
  }, [pathname]);
  return null;
}
