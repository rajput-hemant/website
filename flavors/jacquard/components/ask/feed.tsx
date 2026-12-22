import type { Question } from "@/lib/data/types";

import { sampleLabel } from "./labels";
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
      <div className="relative max-w-md rotate-[-0.6deg] rounded-[3px] border-2 border-dashed border-rule-strong bg-panel/60 px-6 pt-7 pb-6 motion:fine:transition-transform motion:fine:hover:rotate-0">
        <i
          aria-hidden
          className="absolute -top-1.5 left-6 size-3 rounded-full bg-madder shadow-[0_2px_0_rgb(0_0_0/0.25)]"
        />
        <p className="label">Sample 001 · yours?</p>
        <p className="mt-3 font-display text-h3">
          Nothing pinned to the board yet.
        </p>
        <p className="mt-3 max-w-[42ch] text-ink-soft">
          Ask about something I built, how I work, or anything on your mind. The
          first sampler on the board could be yours.
        </p>
        <a
          href="#start"
          className="thread-link mt-5 inline-flex min-h-11 items-center font-medium"
        >
          Thread the first question
        </a>
      </div>
    );
  }
  return (
    <ol className="sampler-board columns-1 gap-x-7 md:columns-2 xl:columns-3">
      {threads.map((thread, i) => {
        const answered = thread.replies.some((reply) => reply.by === "owner");
        return (
          <li
            key={thread.id}
            data-scene-item={`question:${thread.id}`}
            data-answered={answered ? "" : undefined}
            style={{ rotate: `${TILTS[i % TILTS.length] ?? 0}deg` }}
            className="sampler relative mb-9 inline-block w-full min-w-0 break-inside-avoid rounded-[3px] bg-panel px-5 pt-6 pb-4 shadow-card sm:px-6"
          >
            <i
              aria-hidden
              className="absolute -top-1.5 left-6 size-3 rounded-full bg-madder shadow-[0_2px_0_rgb(0_0_0/0.25)]"
            />
            <Thread thread={thread} label={sampleLabel(startNumber - i)} />
          </li>
        );
      })}
    </ol>
  );
}

/** Each sampler hangs a little off true on its pin, the same way every visit. */
const TILTS = [-0.7, 0.5, -0.3, 0.8, -0.5, 0.3];
