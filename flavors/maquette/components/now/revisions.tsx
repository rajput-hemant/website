import { cn, cssVars } from "@/flavors/maquette/lib/utils";

import type { Now } from "@/lib/data/types";
import { hrefProps } from "@/lib/safe-href";

/** Revision letters, A to Z, as a drawing's revision block counts them. */
export const revision = (i: number) =>
  String.fromCharCode(65 + (i % 26)) +
  (i >= 26 ? String(Math.floor(i / 26)) : "");

/**
 * What the model is being revised for now: sheets of tracing paper laid
 * one over the last, lettered as a drawing's revision block. The newest is
 * the top sheet, full strength; the ones under it show through, fainter
 * the deeper they lie.
 */
export function Revisions({
  items,
  className,
}: {
  items: Now["items"];
  className?: string;
}) {
  return (
    <ol className={cn("mq-trace", className)}>
      {items.map((item, i) => (
        <li
          key={item.text}
          data-current={i === 0 ? "" : undefined}
          style={cssVars({ "--depth": String(i) })}
          className="mq-sheet grid grid-cols-[4.5ch_minmax(0,1fr)] gap-x-3"
        >
          <span className="num whitespace-nowrap text-cut">
            Rev. {revision(items.length - 1 - i)}
          </span>
          <p
            className={cn(
              "font-display leading-snug",
              i === 0
                ? "text-[clamp(1.375rem,1.1rem+0.9vw,1.875rem)] font-light"
                : "text-lg text-soft"
            )}
          >
            {item.link ? (
              <a
                {...hrefProps(item.link)}
                className="underline decoration-line-strong underline-offset-[0.24em] fine:hover:decoration-cut"
              >
                {item.text}
              </a>
            ) : (
              item.text
            )}
          </p>
        </li>
      ))}
    </ol>
  );
}
