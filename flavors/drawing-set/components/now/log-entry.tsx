import { DateStamp, Tag } from "@/flavors/drawing-set/components/ui";

import { updateCategoryLabels } from "@/lib/data/labels";
import { isMonthPrecision } from "@/lib/format";
import { pad2 } from "@/lib/pad2";

import { ItemLink } from "./item-link";
import type { RevisionEntry } from "./types";

/** One changelog entry as a revision-table row: REV, DATE, DESCRIPTION, CATEGORY. */
export function revisionRow(entry: RevisionEntry) {
  const date = (
    <DateStamp
      date={entry.date}
      precision={isMonthPrecision(entry.date) ? "month" : "day"}
    />
  );
  const category = <Tag>{updateCategoryLabels[entry.category]}</Tag>;
  return {
    rev: pad2(entry.rev),
    date,
    description: (
      <span className="normal-case">
        {/* Below `sm` the date and category columns fold in here. */}
        <span className="mb-1.5 flex items-center justify-between gap-3 sm:hidden">
          {date}
          {category}
        </span>
        {entry.text}
        {entry.link && (
          <span className="mt-1 block text-sm">
            <ItemLink href={entry.link} />
          </span>
        )}
      </span>
    ),
    category,
  };
}
