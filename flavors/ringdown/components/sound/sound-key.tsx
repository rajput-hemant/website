"use client";

import * as React from "react";
import { setPrefs, usePrefs } from "@/flavors/ringdown/lib/prefs-store";
import { cn } from "@/flavors/ringdown/lib/utils";

/**
 * The cabinet's sound key, engraved beside the instruments that can be
 * heard: a two-way key, Silent and Heard, wired to the site's own sound
 * preference (off until the visitor turns it on, as in Customize), so the
 * quiet default stays and the sound is offered where it means something.
 * One switch (`aria-pressed`), named for what it does; never printed.
 */
export function SoundKey({ className }: { className?: string }) {
  const { sound } = usePrefs();
  return (
    <button
      type="button"
      aria-pressed={sound}
      onClick={() => setPrefs({ sound: !sound })}
      data-print="hide"
      data-sound-key
      className={cn("rd-sound-key", className)}
    >
      <svg
        aria-hidden
        focusable="false"
        viewBox="0 0 20 16"
        className="rd-sound-mark"
      >
        {/* A fork, and the rings it sends out when heard. */}
        <path d="M5 2v6a2 2 0 0 0 4 0V2M7 10v5" />
        <path d="M12 5.5a3.5 3.5 0 0 1 0 5" className="rd-sound-ring" />
        <path d="M14.5 3.5a6.5 6.5 0 0 1 0 9" className="rd-sound-ring" />
      </svg>
      <span className="sr-only">Sound: </span>
      <span className="rd-sound-way" data-on={sound ? undefined : ""}>
        Silent
      </span>
      <span aria-hidden className="rd-sound-slash">
        /
      </span>
      <span className="rd-sound-way" data-on={sound ? "" : undefined}>
        Heard
      </span>
    </button>
  );
}
