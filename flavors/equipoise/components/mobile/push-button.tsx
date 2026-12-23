"use client";

import { PUSH_EVENT } from "@/flavors/equipoise/lib/mobile/events";

/**
 * A push for the whole mobile, for a keyboard or a reader who would rather
 * not drag: the scene takes it as a breath across every sheet. Shown only
 * while the scene is live (styles.css `.eq-push`), so it never promises
 * motion that is off.
 */
export function PushButton() {
  return (
    <button
      type="button"
      data-print="hide"
      className="eq-push inline-flex min-h-11 items-center gap-2 label text-ink"
      onClick={() => dispatchEvent(new Event(PUSH_EVENT))}
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-4">
        <path
          d="M8 1v5M2 6h12M2 6v3M14 6v4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <circle cx="2" cy="11" r="2" className="fill-paint-red" />
        <circle cx="14" cy="12.5" r="1.5" className="fill-current" />
      </svg>
      Give it a push
    </button>
  );
}
