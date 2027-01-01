"use client";

import * as React from "react";

/**
 * The phone's strip of sheet tabs, brought to the current one when it mounts:
 * only the strip scrolls, never the page, and it rests on a tab's edge. It
 * marks which ends have tabs out of sight, so only those fade (styles.css).
 * From `lg` it is a grid that doesn't scroll, so nothing moves there.
 */
export function SheetStrip({ children, ...props }: React.ComponentProps<"ul">) {
  const ref = React.useRef<HTMLUListElement>(null);
  React.useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const read = () => {
      const span = list.scrollWidth - list.clientWidth;
      list.toggleAttribute("data-before", list.scrollLeft > 1);
      list.toggleAttribute("data-at-end", list.scrollLeft >= span - 1);
    };
    const here = list.querySelector("[aria-current=page]")?.closest("li");
    const span = list.scrollWidth - list.clientWidth;
    if (here && span > 0) {
      const box = list.getBoundingClientRect();
      const start = (el: Element) =>
        el.getBoundingClientRect().left - box.left + list.scrollLeft;
      const tab = start(here);
      const width = here.getBoundingClientRect().width;
      const centred = tab + width / 2 - list.clientWidth / 2;
      // A tab's own edge that keeps the current one whole, nearest the middle.
      const rests = [...list.children]
        .map(start)
        .filter(
          (at) =>
            at <= Math.min(tab, span) + 1 &&
            at >= tab + width - list.clientWidth
        )
        .toSorted((a, b) => Math.abs(a - centred) - Math.abs(b - centred));
      list.scrollLeft = rests[0] ?? centred;
    }
    read();
    list.addEventListener("scroll", read, { passive: true });
    const observer = new ResizeObserver(read);
    observer.observe(list);
    return () => {
      list.removeEventListener("scroll", read);
      observer.disconnect();
    };
  }, []);
  return (
    <ul ref={ref} {...props}>
      {children}
    </ul>
  );
}
