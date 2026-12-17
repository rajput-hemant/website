import type { Question } from "@/lib/data/types";

import { requestLabel } from "./labels";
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
      <div className="engraving rounded-[3px] px-6 py-12 text-center">
        <p className="font-display text-[clamp(1.75rem,1.4rem+1vw,2.375rem)] leading-tight tracking-[-0.02em]">
          The book is <em className="font-display-italic italic">open</em>
        </p>
        <p className="mx-auto mt-3 max-w-[42ch] text-soft">
          No requests engraved yet. Ask about something I built, how I work, or
          anything on your mind, in the order form above.
        </p>
      </div>
    );
  }
  return (
    <ol className="grid gap-5">
      {threads.map((thread, i) => (
        <li
          key={thread.id}
          data-scene-item={`request:${thread.id}`}
          className="engraving rounded-[3px] px-4 py-6 sm:px-7 sm:py-8"
        >
          <Thread thread={thread} label={requestLabel(startNumber - i)} />
        </li>
      ))}
    </ol>
  );
}
