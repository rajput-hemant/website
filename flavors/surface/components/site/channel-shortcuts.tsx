"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { selector } from "@/flavors/surface/content";
import { soundsSoon } from "@/flavors/surface/lib/sound/on-demand";

const TYPING_TARGET =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="slider"]';

/**
 * Press 0 to 4 anywhere to switch channel, as the selector's legend says.
 * The footer's Keys switch (or ⌘K) turns them off (`data-keys="off"`), so
 * speech input and stray key presses never change page by accident.
 */
export function ChannelShortcuts() {
  const router = useRouter();

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat)
        return;
      if (event.isComposing || !/^[0-4]$/.test(event.key)) return;
      if (document.documentElement.dataset.keys === "off") return;
      if (
        event.target instanceof Element &&
        (event.target.closest(TYPING_TARGET) ||
          event.target.closest("[role=dialog]"))
      ) {
        return;
      }
      const channel = selector[Number(event.key)];
      if (!channel) return;
      event.preventDefault();
      soundsSoon((sounds) => sounds.playRelay());
      router.push(channel.href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return null;
}
