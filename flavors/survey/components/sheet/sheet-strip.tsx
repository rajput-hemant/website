"use client";

import * as React from "react";

/**
 * The phone's strip of sheet tabs, brought to the current one when it mounts:
 * only the strip scrolls, never the page. From `lg` it is a grid that doesn't
 * scroll, so nothing moves there.
 */
export function SheetStrip({ children, ...props }: React.ComponentProps<"ul">) {
  const ref = React.useRef<HTMLUListElement>(null);
  React.useEffect(() => {
    const list = ref.current;
    const here = list?.querySelector("[aria-current=page]");
    if (!list || !here || list.scrollWidth <= list.clientWidth) return;
    const tab = here.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    list.scrollLeft +=
      tab.left + tab.width / 2 - (box.left + list.clientWidth / 2);
  }, []);
  return (
    <ul ref={ref} {...props}>
      {children}
    </ul>
  );
}
