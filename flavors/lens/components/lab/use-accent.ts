"use client";

import { createAccentHook } from "@/lib/lab/accent";

/** The beam and the page's ink, live, for this edition's WebGL experiments. */
export const useAccent = createAccentHook({
  server: {
    hue: 236,
    accent: "rgb(59, 68, 201)",
    foreground: "rgb(19, 21, 24)",
    theme: "light",
  },
  accent: () => "var(--color-beam)",
  foreground: "var(--color-ink, CanvasText)",
  defaultHue: 236,
});
