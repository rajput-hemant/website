"use client";

import { soundsIfReady } from "@/flavors/surface/lib/sound/on-demand";
import { cn } from "@/flavors/surface/lib/utils";

/**
 * The talkback key: press it and the message field opens and takes focus,
 * like keying the talkback mic. The On air lamp beside it is CSS: it lights
 * while the field has focus (`.talkback:has(textarea:focus)`).
 */
export function TalkKey({
  field,
  className,
}: {
  /** The id of the element that holds the composer. */
  field: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      data-voice="none"
      onClick={() => {
        const area = document
          .getElementById(field)
          ?.querySelector<HTMLTextAreaElement>("textarea");
        if (!area) return;
        soundsIfReady((sounds) => sounds.playVoice(sounds.VOICES.latch));
        area.focus();
      }}
      className={cn("talk-key", className)}
    >
      <span aria-hidden className="talk-key-cap">
        Talk
      </span>
      <span className="sr-only">Talk: write a message</span>
    </button>
  );
}
