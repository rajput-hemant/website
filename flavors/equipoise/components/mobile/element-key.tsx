import Link from "next/link";
import type { KeyEntry } from "@/flavors/equipoise/lib/collection";
import { STATUS_NAME } from "@/flavors/equipoise/lib/mobile/elements";
import { figureOf } from "@/flavors/equipoise/lib/mobile/labels";
import { elementItem } from "@/flavors/equipoise/lib/mobile/model";
import { cn } from "@/flavors/equipoise/lib/utils";

import { Specimen } from "./specimen";

/**
 * The key to the mobile, as a wall label keys a work's parts: each sheet
 * cut and painted as it hangs, with its figure, name, state and year, and
 * nothing more. The projects index carries the full checklist (lines,
 * stacks, links); this is the legend beside the piece. Pointing at or
 * focusing an entry turns its sheet to face you.
 */
export function ElementKey({
  entries,
  current,
  className,
}: {
  entries: readonly KeyEntry[];
  /** The element this page is about, marked as the current one. */
  current?: number;
  className?: string;
}) {
  if (entries.length === 0) {
    return (
      <p className={cn("caption text-lead text-soft", className)}>
        Nothing hangs here yet. The wire is up, waiting for its first sheet.
      </p>
    );
  }
  return (
    <ol
      className={cn(
        "grid grid-cols-1 gap-px border border-line bg-line min-[30rem]:grid-cols-2 sm:grid-cols-3",
        className
      )}
    >
      {entries.map(({ element, href }) => (
        <li
          key={`${element.index}-${element.slug}`}
          data-scene-item={elementItem(element.index)}
          className="bg-ground"
        >
          <Link
            href={href}
            aria-current={current === element.index ? "page" : undefined}
            className="group grid h-full min-h-20 grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-x-4 p-4 print:grid-cols-[1.5rem_minmax(0,1fr)] print:gap-x-2 print:p-2"
          >
            <Specimen
              element={element}
              size={40}
              className="key-mark size-10 print:size-6"
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-faint figures">
                {figureOf(element.index)}
              </span>
              <span className="block font-semibold tracking-[-0.015em] [overflow-wrap:anywhere] underline decoration-transparent underline-offset-[0.22em] transition-[text-decoration-color] duration-(--duration-ui) group-aria-[current=page]:decoration-ink fine:group-hover:decoration-red">
                {element.name || element.slug || "Untitled"}
              </span>
              <span className="mt-1 block label">
                {STATUS_NAME[element.status]} · {element.year ?? "Undated"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
