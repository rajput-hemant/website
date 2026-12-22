import type { Question } from "@/lib/data/types";

import { queryLabel } from "./labels";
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
      // A blank corrections sheet: ruled lines, a margin rule, and one
      // caret in the margin where the first query will be marked.
      <div className="crop-marks relative grid grid-cols-[3rem_minmax(0,1fr)] bg-sheet shadow-sheet sm:grid-cols-[4.5rem_minmax(0,1fr)]">
        <div aria-hidden className="relative border-r border-pink/70">
          <svg
            viewBox="0 0 24 24"
            className="absolute top-12 right-3 size-6 fill-none stroke-pink [stroke-width:2]"
          >
            <path d="M4 18 12 6l8 12" />
          </svg>
        </div>
        <div className="bg-[repeating-linear-gradient(to_bottom,transparent_0_calc(2rem-1px),var(--color-rule)_calc(2rem-1px)_2rem)] px-5 pt-11 pb-10 sm:px-8">
          <p className="text-h3 leading-8 font-black">
            No queries on the sheet yet.
          </p>
          <p className="mt-0 max-w-[42ch] leading-8 text-ink-soft">
            Ask about something I built, how I work, or anything on your mind.
            The first query could be yours.
          </p>
          <a
            href="#start"
            className="mt-8 inline-flex min-h-11 items-center font-bold underline decoration-pink decoration-2 underline-offset-[0.3em]"
          >
            Mark the first query
          </a>
        </div>
      </div>
    );
  }
  return (
    <ol className="border-t-2 border-ink">
      {threads.map((thread, i) => (
        <li
          key={thread.id}
          data-scene-item={`query:${thread.id}`}
          data-scene-label={queryLabel(startNumber - i)}
          className="border-b border-rule py-8 sm:py-10"
        >
          <Thread thread={thread} label={queryLabel(startNumber - i)} />
        </li>
      ))}
    </ol>
  );
}
