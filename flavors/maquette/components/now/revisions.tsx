import { cn, cssVars } from "@/flavors/maquette/lib/utils";

import type { Now } from "@/lib/data/types";
import { hrefProps } from "@/lib/safe-href";

/** Revision letters, A to Z, as a drawing's revision block counts them. */
export const revision = (i: number) =>
  String.fromCharCode(65 + (i % 26)) +
  (i >= 26 ? String(Math.floor(i / 26)) : "");

/**
 * What the model is being revised for now: sheets of tracing paper fanned
 * across the table, lettered as a drawing's revision block. All of them are
 * current, so all read at full strength; the newest carries the basswood
 * edge.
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
          className="mq-sheet grid content-start gap-y-3"
        >
          <span className="num whitespace-nowrap text-cut">
            Rev. {revision(items.length - 1 - i)}
          </span>
          <p
            className={cn(
              "font-display leading-snug",
              i === 0
                ? "text-[clamp(1.375rem,1.1rem+0.9vw,1.75rem)] font-light"
                : "text-[clamp(1.25rem,1.05rem+0.6vw,1.5rem)] font-light"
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
