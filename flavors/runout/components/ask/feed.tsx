import type { Question } from "@/lib/data/types";

import { letterLabel } from "./labels";
import { Thread } from "./thread";

/**
 * Published threads, latest activity first, each set as a letter on its
 * own sheet. Numbers count down from `startNumber`, so they never shift.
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
      // An empty bag is an invitation to write: nothing to put on paper.
      <div
        data-print="hide"
        className="rounded-[3px] bg-raise px-6 py-12 text-center shadow-lift ring-1 ring-line"
      >
        <p className="text-[1.625rem] leading-tight font-light tracking-[-0.03em]">
          No letters yet.
        </p>
        <p className="mx-auto mt-3 max-w-[42ch] text-soft">
          Ask about something I built, how I work, or anything on your mind. The
          first question could be yours.
        </p>
        <a
          href="#start"
          className="mt-6 inline-flex min-h-11 items-center font-medium underline decoration-accent decoration-2 underline-offset-[0.3em]"
        >
          Ask a question
        </a>
      </div>
    );
  }
  return (
    <ol className="mailbag">
      {threads.map((thread, i) => (
        <li key={thread.id} className="letter">
          <Thread thread={thread} label={letterLabel(startNumber - i)} />
        </li>
      ))}
    </ol>
  );
}
