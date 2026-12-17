import type { Question } from "@/lib/data/types";

import { sampleLabel } from "./labels";
import { OpenChannel } from "./open-channel";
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
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-x-4 border-y border-rule py-4">
        <span className="label font-semibold text-signal">TX 000</span>
        <p className="leading-snug">
          <span className="label text-ink">Loop open.</span>{" "}
          <span className="text-ink-soft">
            No transmissions yet. The first question could be yours.
          </span>{" "}
          <OpenChannel className="rule-link inline-flex min-h-11 items-center font-medium">
            Open the channel
          </OpenChannel>
        </p>
      </div>
    );
  }
  return (
    <ol className="grid items-start gap-x-7 gap-y-9 md:grid-cols-2">
      {threads.map((thread, i) => (
        <li
          key={thread.id}
          data-scene-item={`question:${thread.id}`}
          className="relative min-w-0 rounded-none bg-panel px-5 pt-6 pb-4 shadow-card sm:px-6"
        >
          <i
            aria-hidden
            className="absolute -top-1.5 left-6 size-3 rounded-full bg-signal shadow-[0_2px_0_rgb(0_0_0/0.25)]"
          />
          <Thread thread={thread} label={sampleLabel(startNumber - i)} />
        </li>
      ))}
    </ol>
  );
}
