"use client";

import { createAccentHook } from "@/lib/lab/accent";

/** The signal orange and the page's ink, live, for this edition's WebGL experiments. */
export const useAccent = createAccentHook({
  server: {
    hue: 22,
    accent: "rgb(255, 122, 61)",
    foreground: "rgb(236, 235, 230)",
    theme: "dark",
  },
  accent: () => "var(--color-signal-ink)",
  foreground: "var(--color-ink, CanvasText)",
  defaultHue: 22,
});
