import type { Question } from "@/lib/data/types";

import { ticketLabel } from "./labels";
import { Thread } from "./thread";

/** Published tickets, latest activity first. Numbers count down from `startNumber`, so they never shift. */
export function Feed({
  threads,
  startNumber,
}: {
  threads: Question[];
  startNumber: number;
}) {
  if (threads.length === 0) {
    return (
      <div className="module break-inside-avoid rounded-[10px] px-6 py-12 text-center">
        <p className="text-[1.625rem] leading-tight font-medium tracking-[-0.03em]">
          No tickets on file yet.
        </p>
        <p className="mx-auto mt-3 max-w-[42ch] text-soft">
          Ask about a program, a revision, or how the work gets made. The first
          ticket could be yours.
        </p>
        <a
          href="#start"
          className="mt-6 inline-flex min-h-11 items-center font-medium underline decoration-signal decoration-2 underline-offset-[0.3em] print:hidden"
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
          data-scene-item={`ticket:${thread.id}`}
          className="module rounded-[10px] px-4 py-6 sm:px-7 sm:py-8"
        >
          <Thread thread={thread} label={ticketLabel(startNumber - i)} />
        </li>
      ))}
    </ol>
  );
}
