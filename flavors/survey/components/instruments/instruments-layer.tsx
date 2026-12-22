"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";

import { Atlas } from "./atlas";
import { ReliefControls } from "./relief-controls";
import { RevisionScrubber } from "./revision-scrubber";
import { SectionLine } from "./section-line";
import { Traverse } from "./traverse";

const controllers: Record<
  string,
  React.ComponentType<{ host: HTMLElement }> | undefined
> = {
  atlas: Atlas,
  relief: ReliefControls,
  traverse: Traverse,
  section: SectionLine,
  revision: RevisionScrubber,
};

/**
 * The survey's instruments, loaded with the deferred layers after idle: the
 * pages render their ground, lists and text on the server and mark an empty
 * `[data-instrument]` host where a control belongs; this layer finds those
 * hosts on each page and mounts the control into them. Until it does (and
 * with no script at all) every page is complete without them.
 */
export function InstrumentsLayer() {
  const pathname = usePathname();
  const [hosts, setHosts] = React.useState<HTMLElement[]>([]);

  React.useEffect(() => {
    // After the new page has painted, so its hosts are in the document.
    const frame = requestAnimationFrame(() =>
      setHosts([...document.querySelectorAll<HTMLElement>("[data-instrument]")])
    );
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return hosts.map((host, i) => {
    const Controller = controllers[host.dataset.instrument ?? ""];
    return Controller
      ? createPortal(<Controller host={host} />, host, `${pathname}-${i}`)
      : null;
  });
}
