"use client";

import * as React from "react";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * The traverse instrument on a site report: the walker on the strip follows
 * the reading (the station whose part holds the reading line, and how far
 * through it), the current station is marked `aria-current="step"`, and a
 * drag along the strip walks the page to that point. The station links stay
 * the keyboard and no-script route; the drag is a pointer convenience.
 */
export function Traverse({ host }: { host: HTMLElement }) {
  const strip = host.parentElement;
  const [ids] = React.useState(() =>
    [
      ...(strip?.querySelectorAll<HTMLElement>("[data-station-link]") ?? []),
    ].map((a) => a.dataset.stationLink ?? "")
  );
  const { index, progress } = useSectionProgress(ids, { line: 0.4 });
  const label = React.useRef<HTMLParagraphElement>(null);

  React.useEffect(() => {
    if (!strip) return;
    const links = strip.querySelectorAll<HTMLElement>("[data-station-link]");
    const walker = strip.querySelector<HTMLElement>("[data-traverse-walker]");
    const span = Math.max(1, ids.length - 1);
    const t = index < 0 ? 0 : Math.min(1, (index + progress) / span);
    links.forEach((link, i) => {
      if (i === index) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
    if (walker) {
      walker.style.left = `${(t * 100).toFixed(2)}%`;
      walker.style.opacity = index < 0 ? "0" : "1";
    }
    const current = links[Math.max(0, index)];
    if (label.current && current) {
      const name = current.querySelector(".sr-only")?.textContent ?? "";
      const height = Number(current.dataset.height ?? 0);
      label.current.textContent = `Stn ${String(Math.max(0, index) + 1).padStart(2, "0")} · ${name} · ground ${height < 0.5 ? "level" : `${Math.round(height)} months up`}`;
    }
  }, [strip, ids.length, index, progress]);

  // Drag along the profile to walk the report. Pointer only: a tap on a
  // station is still a link, and the keyboard uses the links.
  React.useEffect(() => {
    const surface = strip?.querySelector<SVGSVGElement>("svg");
    if (!surface) return;
    let active = -1;
    const go = (event: PointerEvent) => {
      const rect = surface.getBoundingClientRect();
      const t = Math.min(
        1,
        Math.max(0, (event.clientX - rect.left) / rect.width)
      );
      const span = Math.max(1, ids.length - 1);
      const at = t * span;
      const i = Math.min(ids.length - 1, Math.floor(at));
      const target = document.getElementById(ids[i] ?? "");
      if (!target) return;
      const box = target.getBoundingClientRect();
      const y =
        window.scrollY +
        box.top +
        (at - i) * box.height -
        window.innerHeight * 0.4 +
        1;
      window.scrollTo({ top: y, behavior: "instant" });
    };
    const down = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      active = event.pointerId;
      surface.setPointerCapture(active);
      go(event);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId === active) go(event);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== active) return;
      active = -1;
      surface.releasePointerCapture(event.pointerId);
    };
    surface.style.cursor = "ew-resize";
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerup", up);
    surface.addEventListener("pointercancel", up);
    return () => {
      surface.style.cursor = "";
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerup", up);
      surface.removeEventListener("pointercancel", up);
    };
  }, [strip, ids]);

  return (
    <p
      ref={label}
      aria-hidden
      className="caps truncate px-5 pb-2 text-ink-soft tabular-nums"
    />
  );
}
