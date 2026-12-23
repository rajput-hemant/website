"use client";

import * as React from "react";
import { cn } from "@/flavors/benchlight/lib/utils";

export type Kind = { key: string; label: string; count: number };

/**
 * The day book's thumb index: a tab cut into the ledger's edge for each
 * kind of entry (work, projects, the site, learning), and one for every
 * entry. A tab pressed keeps only its entries on the page (and only the
 * years that have one); pressed again, or "All", shows the whole book.
 */
export function DaybookIndex({
  kinds,
  total,
  className,
}: {
  kinds: readonly Kind[];
  total: number;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [kind, setKind] = React.useState<string | null>(null);

  React.useEffect(() => {
    const book = ref.current?.closest<HTMLElement>(".bn-daybook");
    if (!book) return;
    if (kind) book.dataset.kind = kind;
    else delete book.dataset.kind;
    for (const year of book.querySelectorAll<HTMLElement>(".bn-daybook-year")) {
      let shown = 0;
      for (const row of year.querySelectorAll<HTMLElement>(".bn-daybook-row")) {
        const keep = !kind || row.dataset.kind === kind;
        row.hidden = !keep;
        if (keep) shown++;
      }
      year.hidden = shown === 0;
    }
  }, [kind]);

  const tab = (key: string | null, label: string, count: number) => (
    <button
      key={key ?? "all"}
      type="button"
      aria-pressed={kind === key}
      onClick={() => setKind(kind === key && key ? null : key)}
      className="bn-thumb"
    >
      <span>{label}</span>
      <span className="bn-thumb-count figures">{count}</span>
    </button>
  );

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Show in the day book"
      data-print="hide"
      className={cn("bn-thumbs", className)}
    >
      {tab(null, "All", total)}
      {kinds.map((k) => tab(k.key, k.label, k.count))}
    </div>
  );
}
