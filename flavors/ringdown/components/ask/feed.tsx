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
      <div className="rd-letters-empty break-inside-avoid print:p-4">
        <p className="label figures">{requestLabel(1)}</p>
        <p className="rd-letters-empty-title">No letters yet.</p>
        <p className="mt-3 max-w-[42ch] text-soft">
          Ask about something I built, how I work, or anything on your mind. The
          first question could be yours.
        </p>
        <a
          href="#start"
          className="mt-5 inline-flex min-h-11 items-center underline decoration-accent underline-offset-[0.2em] print:hidden"
        >
          Ask a question
        </a>
      </div>
    );
  }
  return (
    <ol className="grid gap-5">
      {threads.map((thread, i) => (
        <li
          key={thread.id}
          data-scene-item={`request:${thread.id}`}
          className="panel px-4 py-6 sm:px-7 sm:py-8"
        >
          <Thread thread={thread} label={requestLabel(startNumber - i)} />
        </li>
      ))}
    </ol>
  );
}
