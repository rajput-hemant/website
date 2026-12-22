"use client";

import * as React from "react";
import { penTime } from "@/flavors/ringdown/lib/harmonograph/envelope";
import { setScrub } from "@/flavors/ringdown/lib/harmonograph/scrub";
import { cn } from "@/flavors/ringdown/lib/utils";

import { useMotionOn } from "@/components/semantic/use-root-data";

/** Where the reading line sits, as a share of the viewport from the top. */
const LINE = 0.4;

/**
 * The project page's reading model: the reader's scroll is the pen's time.
 * It measures where the story's sections start, and on each scroll (at
 * most once a frame, nothing while the page is still) writes the pen's
 * time to `--pen` on itself, for the drawing on the card and the cursor on
 * the envelope, marks the current section's marks, and hands the time to
 * the live instrument. With motion off the pen moves a whole section at a
 * time. Without script `--pen` stays 1: the figure drawn whole.
 */
export function PenReader({
  ids,
  className,
  children,
}: {
  /** The story's section ids, in order. */
  ids: readonly string[];
  className?: string;
  children: React.ReactNode;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  const motion = useMotionOn();
  const key = ids.join(" ");

  React.useEffect(() => {
    const el = root.current;
    const list = key ? key.split(" ") : [];
    if (!el || list.length === 0) return;
    const story = el.querySelector<HTMLElement>("[data-story]");
    const sections = list.map((id) => document.getElementById(id));
    const tops = new Float64Array(list.length);
    let end = 0;
    let pen = -1;
    let current = -2;
    let frame = 0;
    const marks = el.querySelectorAll<HTMLElement>("[data-mark]");
    const names = el.querySelectorAll<HTMLElement>("[data-mark-name]");

    const measure = () => {
      const y = window.scrollY;
      sections.forEach((s, i) => {
        tops[i] = s ? s.getBoundingClientRect().top + y : 0;
      });
      // The title and links count toward the first section.
      if (story) tops[0] = story.getBoundingClientRect().top + y;
      const last = sections[sections.length - 1];
      end = last ? last.getBoundingClientRect().bottom + y : 0;
    };

    const update = () => {
      frame = 0;
      const line = window.scrollY + window.innerHeight * LINE;
      const n = list.length;
      // At the foot of the page the story is read: the pen lifts.
      const bottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;
      let t = bottom ? 1 : penTime(line, tops, end);
      const index = Math.min(n - 1, Math.floor(t * n));
      if (!motion) t = Math.min(1, (index + 1) / n);
      if (Math.abs(t - pen) > 0.0005) {
        pen = t;
        el.style.setProperty("--pen", t.toFixed(4));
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
    if (story) ro.observe(story);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
      el.removeAttribute("data-pen-live");
      el.style.removeProperty("--pen");
      setScrub(null);
    };
  }, [key, motion]);

  return (
    <div ref={root} className={cn("rd-reader", className)}>
      {children}
    </div>
  );
}
