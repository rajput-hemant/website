"use client";

import * as React from "react";
import {
  penTime,
  sectionAt,
  sectionSwings,
  shares,
  starts,
} from "@/flavors/ringdown/lib/harmonograph/envelope";
import { arcAt } from "@/flavors/ringdown/lib/harmonograph/path";
import { setScrub } from "@/flavors/ringdown/lib/harmonograph/scrub";
import { cn } from "@/flavors/ringdown/lib/utils";

import { useMotionOn } from "@/components/semantic/use-root-data";

/** Where the reading line sits, as a share of the viewport from the top. */
const LINE = 0.4;

const swingsText = (from: number, to: number) =>
  from === to ? `Swing ${from}` : `Swings ${from} to ${to}`;

/**
 * The project page's reading model: the reader's scroll is the pen's time.
 * The pen is down (0) with the page at its top and lifts (1) as "The pen
 * lifts" (`[data-pen-lift]`) comes up to the reading line, and every pixel
 * between moves it the same, so each section takes the share of the
 * figure its height earns. On each scroll (at most once a frame, nothing
 * while the page is still) it writes the pen's time to `--pen` on itself
 * (the envelope's cursor) and the share of the line drawn by then to
 * `--pen-arc` (the card's ink, drawn by length), marks the current
 * section, and hands the time to the live instrument. With motion off the
 * pen moves a whole section at a time. Without script both stay 1: the
 * figure drawn whole.
 */
export function PenReader({
  ids,
  arc,
  swings,
  className,
  children,
}: {
  /** The story's section ids, in order. */
  ids: readonly string[];
  /** The figure's arc profile (path.ts `arcProfile`). */
  arc: readonly number[];
  /** The figure's swings, for the sections' labels. */
  swings: number;
  className?: string;
  children: React.ReactNode;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  const motion = useMotionOn();
  const key = ids.join(" ");
  const profile = arc.join(" ");

  React.useEffect(() => {
    const el = root.current;
    const list = key ? key.split(" ") : [];
    if (!el || list.length === 0) return;
    const curve = profile.split(" ").map(Number);
    const lift = el.querySelector<HTMLElement>("[data-pen-lift]");
    const sections = list.map((id) => document.getElementById(id));
    const n = list.length;
    let start = 0;
    let end = 1;
    let at = starts(shares(list.map(() => 1)));
    let pen = -1;
    let current = -2;
    let frame = 0;
    const marks = el.querySelectorAll<HTMLElement>("[data-mark]");
    const names = el.querySelectorAll<HTMLElement>("[data-mark-name]");
    const labels = el.querySelectorAll<HTMLElement>("[data-swings]");

    const measure = () => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      start = vh * LINE;
      const room = document.documentElement.scrollHeight - vh + vh * LINE - 1;
      const liftTop = lift ? lift.getBoundingClientRect().top + y : room;
      // The lift must be reachable: a short page ends where it can.
      end = Math.max(start + 1, Math.min(liftTop, room));
      const tops = sections.map((s) =>
        s ? s.getBoundingClientRect().top + y : start
      );
      // The title and the links count toward the first section.
      tops[0] = start;
      const heights = tops.map((top, i) =>
        Math.max(0, Math.min(end, tops[i + 1] ?? end) - Math.max(start, top))
      );
      const parts = shares(heights);
      at = starts(parts);
      // The marks on the envelope move by translate, so nothing shifts.
      marks.forEach((m) => {
        const i = Number(m.dataset.mark);
        m.style.setProperty("--at", (at[i] ?? 0).toFixed(4));
        m.style.setProperty("--w", (parts[i] ?? 1 / n).toFixed(4));
      });
      labels.forEach((l) => {
        const i = Number(l.dataset.swings);
        const { from, to } = sectionSwings(i, parts, swings);
        const text = swingsText(from, to);
        if (l.textContent !== text) l.textContent = text;
      });
    };

    const update = () => {
      frame = 0;
      const line = window.scrollY + window.innerHeight * LINE;
      let t = penTime(line, start, end);
      const index = sectionAt(t, at);
      if (!motion) t = t >= 1 ? 1 : (at[index + 1] ?? 1);
      if (Math.abs(t - pen) > 0.0005) {
        pen = t;
        el.style.setProperty("--pen", t.toFixed(4));
        el.style.setProperty("--pen-arc", arcAt(curve, t).toFixed(4));
        if (motion) setScrub(t);
      }
      if (index !== current) {
        current = index;
        for (const m of marks) {
          m.toggleAttribute("data-current", Number(m.dataset.mark) === index);
          m.toggleAttribute("data-past", Number(m.dataset.mark) < index);
        }
        for (const m of names) {
          m.hidden = Number(m.dataset.markName) !== index;
        }
      }
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    const remeasure = () => {
      measure();
      schedule();
    };

    measure();
    update();
    el.setAttribute("data-pen-live", "");
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
      el.removeAttribute("data-pen-live");
      el.style.removeProperty("--pen");
      el.style.removeProperty("--pen-arc");
      setScrub(null);
    };
  }, [key, motion, profile, swings]);

  return (
    <div ref={root} className={cn("rd-reader", className)}>
      {children}
    </div>
  );
}
