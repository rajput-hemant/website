import Link from "next/link";
import type { KeyEntry } from "@/flavors/raking/lib/collection";
import { figureOf, stoneItem } from "@/flavors/raking/lib/garden/model";
import { FORM_NAME, STATUS_NAME } from "@/flavors/raking/lib/garden/stones";
import { cn } from "@/flavors/raking/lib/utils";

import { StoneGlyph } from "./stone-glyph";

/**
 * The key to the plate: each stone's figure, its project and its facts.
 * Pointing at or focusing a row rings its stone in the garden.
 */
export function StoneKey({
  entries,
  current,
  className,
}: {
  entries: readonly KeyEntry[];
  /** The stone this page is about, marked as the current one. */
  current?: number;
  className?: string;
}) {
  if (entries.length === 0) {
    return (
      <p className={cn("text-lead text-soft", className)}>
        The gravel is raked and waiting. No stone has been set yet.
      </p>
    );
  }
  return (
    <ol className={cn("rl-key border-t border-line-strong", className)}>
      {entries.map(({ stone, tagline, href }) => (
        <li
          key={`${stone.index}-${stone.slug}`}
          data-scene-item={stoneItem(stone.index)}
          className="rl-key-row border-b border-line"
        >
          <Link
            href={href}
            aria-current={current === stone.index ? "page" : undefined}
            className="group grid min-h-16 grid-cols-[2.25rem_2.5rem_minmax(0,1fr)] items-start gap-x-4 py-5 sm:grid-cols-[2.25rem_3rem_minmax(0,1fr)_11rem_4rem]"
          >
            <span className="pt-1 label text-faint figures">
              {figureOf(stone.index)}
            </span>
            <StoneGlyph stone={stone} className="size-10" />
            <span className="min-w-0">
              <span className="block font-display text-h3 underline decoration-transparent decoration-1 underline-offset-[0.2em] transition-[text-decoration-color,color] duration-(--duration-ui) group-aria-[current=page]:decoration-ink fine:group-hover:decoration-accent">
                {stone.name || stone.slug || "Untitled"}
              </span>
              {tagline ? (
                <span className="mt-1.5 block max-w-[52ch] text-sm text-soft">
                  {tagline}
                </span>
              ) : null}
              <span className="rl-key-meta mt-2 block label sm:hidden">
                {STATUS_NAME[stone.status] ?? stone.status} ·{" "}
                {stone.year ?? "Undated"}
              </span>
            </span>
            <span className="rl-key-wide hidden pt-1.5 sm:block">
              <span className="block label text-ink">
                {STATUS_NAME[stone.status] ?? stone.status}
              </span>
              <span className="mt-1 block text-sm text-faint">
                {FORM_NAME[stone.form]}
              </span>
            </span>
            <span className="rl-key-wide hidden pt-1 text-right text-sm text-soft figures sm:block">
              {stone.year ?? "n.d."}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
