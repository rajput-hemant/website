"use client";

import { createAccentHook } from "@/lib/lab/accent";

/** Signal red and the page's ink, live, for this edition's WebGL experiments. */
export const useAccent = createAccentHook({
  server: {
    hue: 10,
    accent: "rgb(210, 41, 29)",
    foreground: "rgb(18, 20, 23)",
    theme: "light",
  },
  accent: () => "var(--color-signal)",
  foreground: "var(--color-ink, CanvasText)",
  defaultHue: 10,
});
