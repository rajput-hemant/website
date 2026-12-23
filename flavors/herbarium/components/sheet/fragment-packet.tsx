"use client";

import * as React from "react";

import { safeHref } from "@/lib/safe-href";

/**
 * The fragment packet glued to a sheet: a folded paper envelope that holds
 * what fell off the specimen. Here it holds the habitat (the stack, whose
 * count set the nodes on the stem) and the ways to see the plant growing.
 * A native `<details>`: it opens without script. Its flap is a real fold of
 * card, two faces and an edge, that swings up and back on its crease (motion
 * on), and the slip inside is drawn up out of the pocket. Escape or a press
 * anywhere off the packet puts the slip back.
 */
export function FragmentPacket({
  stack,
  links,
}: {
  stack: readonly string[];
  links: readonly { label: string; href: string }[];
}) {
  const ref = React.useRef<HTMLDetailsElement>(null);

  // Always listening (and doing nothing while the packet is shut), so a
  // press that comes before the toggle event has been handled still closes it.
  React.useEffect(() => {
    const packet = ref.current;
    if (!packet) return;
    const close = (focus: boolean) => {
      packet.open = false;
      if (focus) packet.querySelector("summary")?.focus();
    };
    const onKey = (event: KeyboardEvent) => {
      if (!packet.open || event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      event.preventDefault();
      close(packet.contains(document.activeElement));
    };
    const onDown = (event: PointerEvent) => {
      if (!packet.open) return;
      if (event.target instanceof Node && packet.contains(event.target)) return;
      close(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <details ref={ref} className="packet">
      <summary className="packet__front">
        <span aria-hidden className="packet__envelope">
          <span className="packet__pocket" />
          <span className="packet__flap">
            <span className="packet__face packet__face--out" />
            <span className="packet__edge" />
            <span className="packet__edge packet__edge--2" />
            <span className="packet__face packet__face--in" />
          </span>
        </span>
        <span className="packet__label">
          <span className="label text-ink">Fragment packet</span>
          <span className="block text-sm text-soft">
            Habitat: {stack.length} associated species
            {links.length > 0
              ? `, ${links.length} ${links.length === 1 ? "link" : "links"}`
              : ""}
          </span>
        </span>
      </summary>
      <div className="packet__contents">
        <p className="label">Habitat &middot; the stack</p>
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {stack.map((item) => (
            <li key={item} className="text-lead">
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-soft">
          Their count sets the nodes on the stem.
        </p>
        {links.length > 0 ? (
          <ul className="packet__links mt-3 flex flex-wrap gap-x-5 border-t border-line pt-2">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={safeHref(link.href)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-accent underline decoration-current underline-offset-[0.3em] fine:hover:text-ink"
                >
                  {link.label} <span aria-hidden>↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </details>
  );
}
