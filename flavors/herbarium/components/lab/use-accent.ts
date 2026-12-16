"use client";

import { createAccentHook } from "@/lib/lab/accent";

/** The stamp's violet and the page's ink, live, for this edition's WebGL experiments. */
export const useAccent = createAccentHook({
  server: {
    hue: 262,
    accent: "rgb(185, 166, 236)",
    foreground: "rgb(231, 227, 213)",
    theme: "dark",
  },
  accent: () => "var(--color-accent)",
  foreground: "var(--color-ink, CanvasText)",
  defaultHue: 262,
});
