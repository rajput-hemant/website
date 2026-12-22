import type { Question } from "@/lib/data/types";

import { CommentCard, isAnswered } from "./card";
import { BLANK_CARD, sleeveLabel } from "./labels";
import { Thread } from "./thread";

/** Published threads, latest activity first. Numbers count down from `startNumber`, so they never shift. */
export function Feed({
  threads,
  startNumber,
}: {
  threads: Question[];
  startNumber: number;
}) {
  if (threads.length === 0) {
    return (
      <p
        data-scene-item={BLANK_CARD}
        className="max-w-[52ch] border-t border-line pt-4 text-soft"
      >
        <span className="num text-ink">Card 001 is still blank.</span> No
        questions on the board yet: the blank frame on the model is waiting for
        the first one.
      </p>
    );
  }
  return (
    <ol className="grid gap-5">
      {threads.map((thread, i) => (
        <CommentCard
          as="li"
          key={thread.id}
          data-scene-item={`card:${thread.id}`}
          answered={isAnswered(thread)}
        >
          <Thread thread={thread} label={sleeveLabel(startNumber - i)} />
        </CommentCard>
      ))}
    </ol>
  );
}
