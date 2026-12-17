import { sheets } from "@/flavors/press/content";

import { isAction, type Item } from "@/lib/command/items";
import { pad2 } from "@/lib/pad2";

/** Where a page outside the eight sheets sits, and what it is called here. */
const EXTRA: Record<string, { after: number; label: string; job: string }> = {
  // The changelog is the log at the foot of /now (sheet 6).
  "/changelog": { after: 6, label: "Log", job: "Now, the log" },
  "/owner": { after: 9, label: "Owner", job: "Author only" },
};

/**
 * ⌘K's pages in sheet order, named as the header and the frame name them:
 * "Experience" for /work, the sheet number and job as the subtitle, so the
 * list reads like the `g` + number hints under it.
 */
export function inSheetOrder<T extends Item>(items: readonly T[]): T[] {
  const placed = items.map((item, i) => {
    if (isAction(item) || item.group !== "Pages") return { item, at: 100 + i };
    const sheet = sheets.find((s) => s.href === item.href);
    if (sheet) {
      return {
        item: {
          ...item,
          title: sheet.label,
          subtitle: `Sheet ${pad2(sheet.n)} / ${sheet.job}`,
        },
        at: sheet.n,
      };
    }
    const extra = EXTRA[item.href];
    if (extra) {
      return {
        item: { ...item, title: extra.label, subtitle: extra.job },
        at: extra.after + 0.5,
      };
    }
    return { item, at: 50 + i };
  });
  return placed.sort((a, b) => a.at - b.at).map((p) => p.item);
}
