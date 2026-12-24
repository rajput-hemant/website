import type { Question } from "@/lib/data/types";

import { questionLabel } from "./labels";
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
      <div
        data-print="hide"
        className="sheet rounded-[14px] px-6 py-14 text-center"
      >
        <p className="text-h3 font-light">Nothing under the eyepiece yet.</p>
        <p className="mx-auto mt-3 max-w-[42ch] text-soft">
          Ask about something I built, how I work, or anything on your mind. The
          first question could be yours.
        </p>
        <a
          href="#start"
          className="mt-6 inline-flex min-h-11 items-center font-medium text-beam underline decoration-current underline-offset-[0.28em]"
        >
          Ask a question
        </a>
      </div>
    );
  }
  return (
    <ol className="grid">
      {threads.map((thread, i) => (
        <li
          key={thread.id}
          className="grid gap-x-10 border-t border-line pt-7 pb-8 md:grid-cols-[8rem_minmax(0,1fr)]"
        >
          <span
            aria-hidden
            className="hidden text-h2 leading-none font-extralight text-faint md:block"
          >
            {String(Math.max(1, startNumber - i)).padStart(3, "0")}
          </span>
          <Thread thread={thread} label={questionLabel(startNumber - i)} />
        </li>
      ))}
    </ol>
  );
}
