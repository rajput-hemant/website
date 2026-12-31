import {
  LazyReviewTable,
  type ReviewItem,
} from "@/flavors/maquette/components/model/lazy-review-table";

import { excerpt } from "@/lib/ask/format";
import type { Question } from "@/lib/data/types";

import { isAnswered } from "./card";
import { BLANK_CARD, sleeveLabel } from "./labels";

/**
 * This board's cards on the review table: an answered card stands two
 * storeys of white card (the question and the answer under it), a card
 * still waiting is a one-storey basswood frame. Numbered as the feed
 * numbers them; a click on one brings its thread into view.
 */
export function AskTable({
  threads,
  startNumber,
  className,
}: {
  threads: readonly Question[];
  startNumber: number;
  className?: string;
}) {
  const answered = threads.filter(isAnswered).length;
  const items = threads.map((thread, i): ReviewItem => {
    const done = isAnswered(thread);
    return {
      id: `card:${thread.id}`,
      n: Math.max(1, startNumber - i),
      name: `${sleeveLabel(startNumber - i)}: ${excerpt(thread.body, 28)}`,
      material: done ? "card" : "wood",
      storeys: done ? 2 : 1,
    };
  });
  // An empty board still has its first card waiting, blank, a frame only.
  const shown: ReviewItem[] =
    items.length > 0
      ? items
      : [
          {
            id: BLANK_CARD,
            n: 1,
            name: `${sleeveLabel(1)}, still blank`,
            material: "wood",
            storeys: 1,
          },
        ];
  return (
    <div className={className}>
      <LazyReviewTable
        route="ask"
        items={shown}
        size={{ cols: 2, rows: 1 }}
        label={
          threads.length === 0
            ? "The review table, one blank card waiting"
            : `${threads.length} comment ${threads.length === 1 ? "card" : "cards"} on the review table`
        }
        hint="Point at a card to lift it · click one to read it"
        stageClassName="aspect-[4/3]"
        frames={[{ aspect: 4 / 3 }]}
        legend={
          <p className="flex flex-wrap gap-x-4 gap-y-1 num">
            <span>
              <i
                aria-hidden
                className="mr-1.5 inline-block size-2.5 bg-piece align-[-1px] shadow-[inset_0_0_0_1px_var(--color-piece-edge)]"
              />
              White card, answered: {answered}
            </span>
            <span>
              <i
                aria-hidden
                className="mr-1.5 inline-block size-2.5 border border-wood align-[-1px]"
              />
              Basswood frame, waiting: {threads.length - answered}
            </span>
          </p>
        }
      />
    </div>
  );
}
