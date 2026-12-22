import type { Question } from "@/lib/data/types";

import { sleeveLabel } from "./labels";
import { Thread } from "./thread";

/**
 * Published threads, latest activity first, as glassine sleeves standing in
 * a file box: each one overlaps the one behind it and lifts when pointed at
 * or focused. Numbers count down from `startNumber`, so they never shift.
 */
export function Feed({
  threads,
  startNumber,
}: {
  threads: Question[];
  startNumber: number;
}) {
  if (threads.length === 0) {
    return (
      <div className="file-box px-4 pt-10 pb-8 sm:px-8">
        <div aria-hidden className="flex gap-3">
          {["A to F", "G to M", "N to Z"].map((tab) => (
            <span key={tab} className="file-divider edge">
              {tab}
            </span>
          ))}
        </div>
        <div className="mx-auto max-w-[44ch] py-10 text-center">
          <p className="text-[1.625rem] leading-tight font-bold tracking-[-0.03em]">
            An empty box, dividers and all.
          </p>
          <p className="mt-3 text-soft">
            Ask about something I built, how I work, or anything on your mind.
            The first sleeve filed could be yours.
          </p>
          <a
            href="#start"
            className="mt-6 inline-flex min-h-11 items-center font-bold underline decoration-grease decoration-2 underline-offset-[0.3em]"
          >
            Ask a question
          </a>
        </div>
      </div>
    );
  }
  return (
    <ol className="file-box grid px-3 pt-6 pb-4 sm:px-6">
      {threads.map((thread, i) => (
        <li
          key={thread.id}
          data-scene-item={`sleeve:${thread.id}`}
          data-tab={sleeveLabel(startNumber - i)}
          className="sleeve filed-sleeve rounded-[3px] px-4 pt-7 pb-6 sm:px-7 sm:pb-8"
        >
          <Thread thread={thread} label={sleeveLabel(startNumber - i)} />
        </li>
      ))}
    </ol>
  );
}
