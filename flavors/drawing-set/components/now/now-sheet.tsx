import type { Now } from "@/lib/data/types";
import { pad2 } from "@/lib/pad2";

import { ItemLink } from "./item-link";

/**
 * The current focus, drawn the way a revision is marked on a drawing: each
 * change sits in a revision cloud with a delta tag carrying the revision
 * number and its item number (`.rev-cloud`, `.rev-delta` in styles.css).
 */
export function NowSheet({ items, rev }: { items: Now["items"]; rev: string }) {
  return (
    <ol className="grid gap-x-10 gap-y-12 pt-4 md:grid-cols-2">
      {items.map((item, index) => (
        <li key={item.text} className="rev-cloud">
          <span className="rev-delta">
            <span className="sr-only">Change </span>
            {pad2(index + 1)}
          </span>
          <p className="text-[1.1875rem] leading-snug text-ink">{item.text}</p>
          {item.link && (
            <p className="mt-2 text-sm text-ink-soft">
              <ItemLink href={item.link} />
            </p>
          )}
          <p
            aria-hidden
            className="mt-4 font-mono text-[0.625rem] tracking-[0.1em] text-ink-faint uppercase"
          >
            Rev {rev} · item {pad2(index + 1)}
          </p>
        </li>
      ))}
    </ol>
  );
}
