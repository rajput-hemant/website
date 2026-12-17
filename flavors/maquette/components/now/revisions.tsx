import { cn } from "@/flavors/maquette/lib/utils";

import type { Now } from "@/lib/data/types";
import { hrefProps } from "@/lib/safe-href";

/** Revision letters, A to Z, as a drawing's revision block counts them. */
export const revision = (i: number) =>
  String.fromCharCode(65 + (i % 26)) +
  (i >= 26 ? String(Math.floor(i / 26)) : "");

/**
 * What the model is being revised for now: one card per item, lettered as
 * a drawing's revision block, the newest on top.
 */
export function Revisions({
  items,
  className,
}: {
  items: Now["items"];
  className?: string;
}) {
  return (
    <ol
      className={cn(
        "grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3",
        className
      )}
    >
      {items.map((item, i) => (
        <li
          key={item.text}
          data-current={i === 0 ? "" : undefined}
          className="comment-card grid grid-cols-[4.5ch_minmax(0,1fr)] gap-x-3 rounded-[2px] p-5 not-data-current:opacity-80 not-data-current:shadow-none data-current:sm:col-span-2 data-current:lg:col-span-3"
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
