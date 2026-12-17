import Link from "next/link";
import {
  REGIME_NAME,
  STATUS_NAME,
  topology,
} from "@/flavors/fiducial/lib/chamber/events";
import { eventItem, figureOf } from "@/flavors/fiducial/lib/chamber/model";
import type { KeyEntry } from "@/flavors/fiducial/lib/collection";
import { cn } from "@/flavors/fiducial/lib/utils";

import { EventGlyph } from "./event-glyph";

/**
 * The scanning log: each event's number, its project and what the scanner
 * read in its tracks. Pointing at or focusing a row marks the event on
 * the plate in pencil.
 */
export function EventKey({
  entries,
  current,
  className,
}: {
  entries: readonly KeyEntry[];
  /** The event this page is about, marked as the current one. */
  current?: number;
  className?: string;
}) {
  if (entries.length === 0) {
    return (
      <p className={cn("text-lead text-soft", className)}>
        The chamber was pulsed and the frame is clear. No event has been logged
        yet.
      </p>
    );
  }
  return (
    <ol className={cn("border-t border-line-strong", className)}>
      {entries.map(({ event, tagline, href }) => (
        <li
          key={`${event.index}-${event.slug}`}
          data-scene-item={eventItem(event.index)}
          className="fd-key-row border-b border-line"
        >
          <Link
            href={href}
            aria-current={current === event.index ? "page" : undefined}
            className="group grid min-h-16 grid-cols-[2.25rem_3rem_minmax(0,1fr)] items-start gap-x-4 py-5 sm:grid-cols-[2.25rem_3.5rem_minmax(0,1fr)_10rem_3.5rem]"
          >
            <span className="pt-1.5 label text-faint figures">
              {figureOf(event.index)}
            </span>
            <EventGlyph event={event} className="size-12 sm:size-14" />
            <span className="min-w-0">
              <span className="block font-display text-h3 underline decoration-transparent decoration-1 underline-offset-[0.2em] transition-[text-decoration-color,color] duration-(--duration-ui) group-aria-[current=page]:decoration-ink fine:group-hover:decoration-accent">
                {event.name || event.slug || "Untitled"}
              </span>
              {tagline ? (
                <span className="mt-1.5 block max-w-[52ch] text-sm text-soft">
                  {tagline}
                </span>
              ) : null}
              <span className="mt-2 block label sm:hidden">
                {topology(event)} · {STATUS_NAME[event.status] ?? event.status}{" "}
                · {event.year ?? "Undated"}
              </span>
            </span>
            <span className="hidden pt-1.5 sm:block">
              <span className="block label text-ink">{topology(event)}</span>
              <span className="mt-1 block text-sm text-faint">
                {STATUS_NAME[event.status] ?? event.status},{" "}
                {REGIME_NAME[event.regime]}
              </span>
            </span>
            <span className="hidden pt-1 text-right text-sm text-soft figures sm:block">
              {event.year ?? "n.d."}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
