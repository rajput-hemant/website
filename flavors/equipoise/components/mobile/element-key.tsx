import Link from "next/link";
import type { KeyEntry } from "@/flavors/equipoise/lib/collection";
import { STATUS_NAME } from "@/flavors/equipoise/lib/mobile/elements";
import { figureOf } from "@/flavors/equipoise/lib/mobile/labels";
import { elementItem } from "@/flavors/equipoise/lib/mobile/model";
import { cn } from "@/flavors/equipoise/lib/utils";

import { Specimen } from "./specimen";

/**
 * The key to the mobile, as a wall label lists a work's parts: each sheet
 * cut and painted as it hangs, its figure, the project and its facts.
 * Pointing at or focusing an entry turns its sheet to face you.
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
    <ol className={cn("border-t border-line-strong", className)}>
      {entries.map(({ element, tagline, href }) => (
        <li
          key={`${element.index}-${element.slug}`}
          data-scene-item={elementItem(element.index)}
          className="border-b border-line"
        >
          <Link
            href={href}
            aria-current={current === element.index ? "page" : undefined}
            className="group grid min-h-16 grid-cols-[2.5rem_2rem_minmax(0,1fr)] items-start gap-x-4 py-4 sm:grid-cols-[2.75rem_2.5rem_minmax(0,1fr)_9rem_4rem]"
          >
            <Specimen
              element={element}
              size={40}
              className="key-mark size-10"
            />
            <span className="pt-0.5 text-sm font-medium text-faint figures">
              {figureOf(element.index)}
            </span>
            <span className="min-w-0">
              <span className="block font-semibold tracking-[-0.015em] underline decoration-transparent underline-offset-[0.22em] transition-[text-decoration-color] duration-(--duration-ui) group-aria-[current=page]:decoration-ink fine:group-hover:decoration-red">
                {element.name || element.slug || "Untitled"}
              </span>
              {tagline ? (
                <span className="mt-0.5 block text-sm text-soft">
                  {tagline}
                </span>
              ) : null}
              <span className="mt-1 block label sm:hidden">
                {STATUS_NAME[element.status]} · {element.year ?? "Undated"}
              </span>
            </span>
            <span className="hidden pt-1 label sm:block">
              {STATUS_NAME[element.status]}
            </span>
            <span className="hidden pt-0.5 text-right text-sm text-soft figures sm:block">
              {element.year ?? "n.d."}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
