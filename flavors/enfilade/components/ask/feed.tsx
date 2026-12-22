import type { Question } from "@/lib/data/types";

import { entryLabel } from "./labels";
import { Thread } from "./thread";

/** Published threads as entries ruled one under the next on a page of the book, latest activity first. Numbers count down from `startNumber`, so they never shift. */
export function Feed({
  threads,
  startNumber,
}: {
  threads: Question[];
  startNumber: number;
}) {
  if (threads.length === 0) {
    return (
      <div className="border-y border-line px-2 py-12 text-center">
        <p className="font-display text-[1.875rem] leading-tight">
          No entries in the book yet.
        </p>
        <p className="mx-auto mt-3 max-w-[42ch] text-soft">
          Ask about something I built, how I work, or anything on your mind. The
          first question could be yours.
        </p>
        <a
          href="#start"
          className="mt-6 inline-flex min-h-11 items-center font-medium underline decoration-patina decoration-2 underline-offset-[0.3em]"
        >
          Sign the book
        </a>
      </div>
    );
  }
  return (
    <ol className="grid">
      {threads.map((thread, i) => (
        <li
          key={thread.id}
          data-scene-item={`entry:${thread.id}`}
          className="border-b border-line py-8 first:pt-2 last:border-b-0"
        >
          <Thread thread={thread} label={entryLabel(startNumber - i)} />
        </li>
      ))}
    </ol>
  );
}
