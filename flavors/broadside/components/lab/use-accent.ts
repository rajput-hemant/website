"use client";

import { createAccentHook } from "@/lib/lab/accent";

/** The lime and the page's ink, live, for this edition's WebGL experiments. */
export const useAccent = createAccentHook({
  server: {
    hue: 72,
    accent: "rgb(201, 242, 58)",
    foreground: "rgb(12, 13, 11)",
    theme: "light",
  },
  accent: () => "var(--color-signal)",
  foreground: "var(--color-ink, CanvasText)",
  defaultHue: 72,
});
